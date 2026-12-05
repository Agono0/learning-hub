/**
 * DNS message codec for local discovery (spec 26-local-sync-device-discovery: DISC-006, DISC-007,
 * DISC-008, DISC-009, DISC-037, DISC-038; RFC 6762 and RFC 6763).
 *
 * Runtime-neutral: `TextEncoder`/`TextDecoder` and plain byte arrays, so the same code runs in the
 * browser, a worker and Node. No sockets live here; callers hand the bytes to a platform bridge.
 *
 * What the codec enforces, because a lenient parser is a parsing bug waiting to happen:
 * - Names are labels of 63 octets at most and 255 octets in total, never punycode (DISC-007 rule 7).
 * - Decoding follows compression pointers, with a jump budget, so a hostile message cannot loop.
 * - The QU bit (DISC-038) lives on the question class and the cache-flush bit (DISC-004 rule 4)
 *   lives on the record class; both survive a round trip.
 * - Only the record types discovery uses are accepted: A, AAAA, PTR, SRV, TXT (DISC-008, DISC-009).
 *   Anything else is decoded as `unknown` and ignored by callers, so a newer peer cannot crash us.
 * - Encoding never compresses. Compression is optional on the wire and decoding it is what matters.
 */
import {
  DNS_CLASS_IN,
  DNS_TYPE_A,
  DNS_TYPE_AAAA,
  DNS_TYPE_ANY,
  DNS_TYPE_PTR,
  DNS_TYPE_SRV,
  DNS_TYPE_TXT,
  MAX_DNS_NAME_OCTETS,
  MAX_LABEL_OCTETS,
} from './constants'

/** A parse failure, with the byte offset that failed, so a diagnostic can name it. */
export class DnsFormatError extends Error {
  readonly offset: number

  constructor(message: string, offset: number) {
    super(`${message} (at byte ${offset})`)
    this.name = 'DnsFormatError'
    this.offset = offset
  }
}

export interface DnsQuestion {
  name: string
  type: number
  /** QU bit: the asker wants a unicast answer (DISC-038 rule 1). */
  unicastResponse?: boolean
  class?: number
}

export interface AddressRecordData {
  type: 'A' | 'AAAA'
  address: string
}

export interface PtrRecordData {
  type: 'PTR'
  target: string
}

export interface TxtRecordData {
  type: 'TXT'
  entries: string[]
}

export interface SrvRecordData {
  type: 'SRV'
  priority: number
  weight: number
  port: number
  target: string
}

export interface UnknownRecordData {
  type: 'unknown'
  typeCode: number
  rdata: Uint8Array
}

export type DnsRecordData =
  AddressRecordData | PtrRecordData | TxtRecordData | SrvRecordData | UnknownRecordData

export interface DnsResourceRecord {
  name: string
  ttl: number
  /** Cache-flush bit, set on unique records (DISC-004 rule 4). */
  flush?: boolean
  class?: number
  data: DnsRecordData
}

export interface DnsMessage {
  id: number
  response: boolean
  authoritative: boolean
  questions: DnsQuestion[]
  answers: DnsResourceRecord[]
  authorities: DnsResourceRecord[]
  additionals: DnsResourceRecord[]
}

const FLAG_RESPONSE = 0x8000
const FLAG_AUTHORITATIVE = 0x0400
const FLAG_UNICAST_RESPONSE = 0x8000

/** Octet length of a name's labels, excluding length prefixes and the root byte. */
export function nameOctets(name: string): number {
  const labels = splitLabels(name)
  return labels.reduce((sum, label) => sum + label.length, 0)
}

function splitLabels(name: string): Uint8Array[] {
  const trimmed = name.endsWith('.') ? name.slice(0, -1) : name
  if (trimmed === '') return []
  const encoder = new TextEncoder()
  return trimmed.split('.').map((label) => {
    if (label === '') throw new DnsFormatError('empty label in name', 0)
    const bytes = encoder.encode(label)
    if (bytes.length > MAX_LABEL_OCTETS) {
      throw new DnsFormatError(`label over ${MAX_LABEL_OCTETS} octets: ${label}`, 0)
    }
    return bytes
  })
}

class ByteWriter {
  private readonly bytes: number[] = []

  get length(): number {
    return this.bytes.length
  }

  u8(value: number): void {
    this.bytes.push(value & 0xff)
  }

  u16(value: number): void {
    this.bytes.push((value >> 8) & 0xff, value & 0xff)
  }

  u32(value: number): void {
    this.bytes.push(
      (value >>> 24) & 0xff,
      (value >>> 16) & 0xff,
      (value >>> 8) & 0xff,
      value & 0xff,
    )
  }

  raw(values: Uint8Array | number[]): void {
    for (const value of values) this.bytes.push(value & 0xff)
  }

  name(name: string): void {
    const labels = splitLabels(name)
    const total = labels.reduce((sum, label) => sum + label.length + 1, 0) + 1
    if (total > MAX_DNS_NAME_OCTETS) {
      throw new DnsFormatError(
        `name over ${MAX_DNS_NAME_OCTETS} octets: ${name}`,
        this.bytes.length,
      )
    }
    for (const label of labels) {
      this.u8(label.length)
      this.raw(label)
    }
    this.u8(0)
  }

  toBytes(): Uint8Array {
    return Uint8Array.from(this.bytes)
  }
}

class ByteReader {
  private offset = 0

  constructor(private readonly bytes: Uint8Array) {}

  get position(): number {
    return this.offset
  }

  get remaining(): number {
    return this.bytes.length - this.offset
  }

  u8(): number {
    if (this.offset >= this.bytes.length)
      throw new DnsFormatError('unexpected end of message', this.offset)
    return this.bytes[this.offset++] as number
  }

  u16(): number {
    return (this.u8() << 8) | this.u8()
  }

  u32(): number {
    return ((this.u8() << 24) | (this.u8() << 16) | (this.u8() << 8) | this.u8()) >>> 0
  }

  raw(length: number): Uint8Array {
    if (length < 0 || this.offset + length > this.bytes.length) {
      throw new DnsFormatError('truncated rdata', this.offset)
    }
    const slice = this.bytes.subarray(this.offset, this.offset + length)
    this.offset += length
    return slice
  }

  /** Reads a name, following compression pointers with a jump budget (RFC 1035 section 4.1.4). */
  name(): string {
    const labels: string[] = []
    let jumps = 0
    let cursor = this.offset
    let advanced = false
    const decoder = new TextDecoder()
    for (;;) {
      if (cursor >= this.bytes.length) throw new DnsFormatError('truncated name', cursor)
      const length = this.bytes[cursor] as number
      if ((length & 0xc0) === 0xc0) {
        if (cursor + 1 >= this.bytes.length) throw new DnsFormatError('truncated pointer', cursor)
        const target = ((length & 0x3f) << 8) | (this.bytes[cursor + 1] as number)
        if (!advanced) {
          this.offset = cursor + 2
          advanced = true
        }
        jumps += 1
        if (jumps > 64) throw new DnsFormatError('compression pointer loop', cursor)
        cursor = target
        continue
      }
      if ((length & 0xc0) !== 0) throw new DnsFormatError('reserved label type', cursor)
      cursor += 1
      if (length === 0) {
        if (!advanced) this.offset = cursor
        break
      }
      const labelBytes = this.bytes.subarray(cursor, cursor + length)
      if (labelBytes.length !== length) throw new DnsFormatError('truncated label', cursor)
      labels.push(decoder.decode(labelBytes))
      cursor += length
    }
    return labels.length === 0 ? '.' : `${labels.join('.')}.`
  }
}

function typeCodeOf(data: DnsRecordData): number {
  switch (data.type) {
    case 'A':
      return DNS_TYPE_A
    case 'AAAA':
      return DNS_TYPE_AAAA
    case 'PTR':
      return DNS_TYPE_PTR
    case 'TXT':
      return DNS_TYPE_TXT
    case 'SRV':
      return DNS_TYPE_SRV
    case 'unknown':
      return data.typeCode
  }
}

function writeRdata(writer: ByteWriter, data: DnsRecordData): void {
  switch (data.type) {
    case 'A': {
      writer.raw(parseIpv4(data.address))
      return
    }
    case 'AAAA': {
      writer.raw(parseIpv6(data.address))
      return
    }
    case 'PTR': {
      writer.name(data.target)
      return
    }
    case 'TXT': {
      for (const entry of data.entries) {
        const bytes = new TextEncoder().encode(entry)
        if (bytes.length > 255) throw new DnsFormatError('TXT string over 255 octets', 0)
        writer.u8(bytes.length)
        writer.raw(bytes)
      }
      return
    }
    case 'SRV': {
      writer.u16(data.priority)
      writer.u16(data.weight)
      writer.u16(data.port)
      writer.name(data.target)
      return
    }
    case 'unknown': {
      writer.raw(data.rdata)
      return
    }
  }
}

function writeRecord(writer: ByteWriter, record: DnsResourceRecord): void {
  writer.name(record.name)
  writer.u16(typeCodeOf(record.data))
  const recordClass = record.class ?? DNS_CLASS_IN
  writer.u16(record.flush ? recordClass | FLAG_UNICAST_RESPONSE : recordClass)
  writer.u32(record.ttl)
  const rdataWriter = new ByteWriter()
  writeRdata(rdataWriter, record.data)
  const rdata = rdataWriter.toBytes()
  writer.u16(rdata.length)
  writer.raw(rdata)
}

function writeQuestion(writer: ByteWriter, question: DnsQuestion): void {
  writer.name(question.name)
  writer.u16(question.type)
  const questionClass = question.class ?? DNS_CLASS_IN
  writer.u16(question.unicastResponse ? questionClass | FLAG_UNICAST_RESPONSE : questionClass)
}

/** Encodes a whole message. Questions first, then answers, authorities and additionals. */
export function encodeDnsMessage(message: DnsMessage): Uint8Array {
  const writer = new ByteWriter()
  writer.u16(message.id)
  let flags = 0
  if (message.response) flags |= FLAG_RESPONSE
  if (message.authoritative) flags |= FLAG_AUTHORITATIVE
  writer.u16(flags)
  writer.u16(message.questions.length)
  writer.u16(message.answers.length)
  writer.u16(message.authorities.length)
  writer.u16(message.additionals.length)
  for (const question of message.questions) writeQuestion(writer, question)
  for (const record of message.answers) writeRecord(writer, record)
  for (const record of message.authorities) writeRecord(writer, record)
  for (const record of message.additionals) writeRecord(writer, record)
  return writer.toBytes()
}

function readRecord(reader: ByteReader): DnsResourceRecord {
  const name = reader.name()
  const typeCode = reader.u16()
  const rawClass = reader.u16()
  const ttl = reader.u32()
  const rdataLength = reader.u16()
  const rdataStart = reader.position
  let data: DnsRecordData
  switch (typeCode) {
    case DNS_TYPE_A: {
      const bytes = reader.raw(4)
      data = { type: 'A', address: formatIpv4(bytes) }
      break
    }
    case DNS_TYPE_AAAA: {
      const bytes = reader.raw(16)
      data = { type: 'AAAA', address: formatIpv6(bytes) }
      break
    }
    case DNS_TYPE_PTR: {
      data = { type: 'PTR', target: reader.name() }
      break
    }
    case DNS_TYPE_TXT: {
      const entries: string[] = []
      const decoder = new TextDecoder()
      const end = rdataStart + rdataLength
      while (reader.position < end) {
        const length = reader.u8()
        entries.push(decoder.decode(reader.raw(length)))
      }
      data = { type: 'TXT', entries }
      break
    }
    case DNS_TYPE_SRV: {
      const priority = reader.u16()
      const weight = reader.u16()
      const port = reader.u16()
      data = { type: 'SRV', priority, weight, port, target: reader.name() }
      break
    }
    default: {
      data = { type: 'unknown', typeCode, rdata: reader.raw(rdataLength) }
      break
    }
  }
  if (typeCode !== DNS_TYPE_SRV && typeCode !== DNS_TYPE_PTR) {
    const consumed = reader.position - rdataStart
    if (consumed < rdataLength) reader.raw(rdataLength - consumed)
  }
  return {
    name,
    ttl,
    flush: (rawClass & FLAG_UNICAST_RESPONSE) !== 0,
    class: rawClass & 0x7fff,
    data,
  }
}

/** Decodes a message. Throws `DnsFormatError` on a malformed one instead of guessing. */
export function decodeDnsMessage(bytes: Uint8Array): DnsMessage {
  const reader = new ByteReader(bytes)
  const id = reader.u16()
  const flags = reader.u16()
  const questionCount = reader.u16()
  const answerCount = reader.u16()
  const authorityCount = reader.u16()
  const additionalCount = reader.u16()
  const questions: DnsQuestion[] = []
  for (let index = 0; index < questionCount; index += 1) {
    const name = reader.name()
    const type = reader.u16()
    const rawClass = reader.u16()
    questions.push({
      name,
      type,
      unicastResponse: (rawClass & FLAG_UNICAST_RESPONSE) !== 0,
      class: rawClass & 0x7fff,
    })
  }
  const readSection = (count: number): DnsResourceRecord[] => {
    const records: DnsResourceRecord[] = []
    for (let index = 0; index < count; index += 1) records.push(readRecord(reader))
    return records
  }
  return {
    id,
    response: (flags & FLAG_RESPONSE) !== 0,
    authoritative: (flags & FLAG_AUTHORITATIVE) !== 0,
    questions,
    answers: readSection(answerCount),
    authorities: readSection(authorityCount),
    additionals: readSection(additionalCount),
  }
}

/** Builds a query: questions plus the known-answer section that suppresses duplicates (DISC-006 rule 5). */
export function buildQuery(input: {
  id?: number
  questions: DnsQuestion[]
  knownAnswers?: DnsResourceRecord[]
}): Uint8Array {
  return encodeDnsMessage({
    id: input.id ?? 0,
    response: false,
    authoritative: false,
    questions: input.questions,
    answers: input.knownAnswers ?? [],
    authorities: [],
    additionals: [],
  })
}

/** Builds a response. Responders never attach questions (DISC-006 rule 3). */
export function buildResponse(input: {
  id?: number
  answers: DnsResourceRecord[]
  additionals?: DnsResourceRecord[]
}): Uint8Array {
  return encodeDnsMessage({
    id: input.id ?? 0,
    response: true,
    authoritative: true,
    questions: [],
    answers: input.answers,
    authorities: [],
    additionals: input.additionals ?? [],
  })
}

/** True when a question asks for this record type: exact match, or ANY (DISC-006 rule 2). */
export function questionMatchesType(question: DnsQuestion, recordType: number): boolean {
  return question.type === DNS_TYPE_ANY || question.type === recordType
}

/** True when a question's class matches: exact match, or ANY. */
export function questionMatchesClass(question: DnsQuestion, recordClass: number): boolean {
  const asked = question.class ?? DNS_CLASS_IN
  return asked === DNS_TYPE_ANY || asked === recordClass
}

/** The wire type code of a decoded record, for question matching. */
export function recordTypeCode(record: DnsResourceRecord): number {
  return typeCodeOf(record.data)
}

function parseIpv4(address: string): Uint8Array {
  const parts = address.split('.')
  if (parts.length !== 4) throw new DnsFormatError(`bad IPv4 address: ${address}`, 0)
  const bytes = parts.map((part) => {
    if (!/^\d{1,3}$/.test(part)) throw new DnsFormatError(`bad IPv4 octet: ${part}`, 0)
    const value = Number(part)
    if (value > 255) throw new DnsFormatError(`IPv4 octet out of range: ${part}`, 0)
    return value
  })
  return Uint8Array.from(bytes)
}

function formatIpv4(bytes: Uint8Array): string {
  return Array.from(bytes).join('.')
}

function parseIpv6(address: string): Uint8Array {
  const [head, tail] = address.split('::') as [string, string | undefined]
  const headParts = head === '' ? [] : head.split(':')
  const tailParts = tail === undefined || tail === '' ? [] : tail.split(':')
  const missing = 8 - headParts.length - tailParts.length
  if (tail === undefined ? headParts.length !== 8 : missing < 0) {
    throw new DnsFormatError(`bad IPv6 address: ${address}`, 0)
  }
  const groups = [...headParts, ...Array(tail === undefined ? 0 : missing).fill('0'), ...tailParts]
  const bytes: number[] = []
  for (const group of groups) {
    if (!/^[0-9a-fA-F]{1,4}$/.test(group)) throw new DnsFormatError(`bad IPv6 group: ${group}`, 0)
    const value = Number.parseInt(group, 16)
    bytes.push((value >> 8) & 0xff, value & 0xff)
  }
  if (bytes.length !== 16) throw new DnsFormatError(`bad IPv6 address: ${address}`, 0)
  return Uint8Array.from(bytes)
}

function formatIpv6(bytes: Uint8Array): string {
  const groups: string[] = []
  for (let index = 0; index < 16; index += 2) {
    groups.push((((bytes[index] as number) << 8) | (bytes[index + 1] as number)).toString(16))
  }
  return groups.join(':')
}
