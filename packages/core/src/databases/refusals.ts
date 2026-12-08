/**
 * The catalog keys for the database refusals that are written for the person, not for whoever is
 * reading a log.
 *
 * A `DatabaseError` message is English prose written in core: the API returns it, a log prints it,
 * and a view that shows it shows English to an Arabic reader. A refusal that is meant to be read
 * therefore carries a catalog key beside its message (`DatabaseError.messageKey`), and the view
 * resolves the key in the reader's language before it falls back to the message
 * (`apps/web/src/lib/database-refusal.ts`, #3391).
 *
 * Every refusal in `./properties.ts` that a person can reach from a cell editor or from a
 * property's config carries a key here. The fifteen that do not are the ones only a malformed wire
 * body produces - a date that is not text, a timestamp that is not an integer, a config that is not
 * an object - and they stay keyless on purpose: keying one would put a developer diagnostic in
 * front of a translator and in a catalog a person might one day read.
 */
export const DATABASE_REFUSAL_KEYS = {
  /** A date value whose `end` is earlier than its `start`. */
  dateRangeEndsBeforeStart: 'database.refusal.dateRangeEndsBeforeStart',
  /** A cell value: too long, not an option, not a number, or written to a computed cell. */
  textTooLong: 'database.refusal.textTooLong',
  selectValueNotAnOption: 'database.refusal.selectValueNotAnOption',
  clockTimeNotATime: 'database.refusal.clockTimeNotATime',
  dateNotACalendarDay: 'database.refusal.dateNotACalendarDay',
  timezoneNotKnown: 'database.refusal.timezoneNotKnown',
  numberNotFinite: 'database.refusal.numberNotFinite',
  formulaCellNotWritable: 'database.refusal.formulaCellNotWritable',
  relationHoldsOneRow: 'database.refusal.relationHoldsOneRow',
  rollupCellNotWritable: 'database.refusal.rollupCellNotWritable',
  buttonCellNotWritable: 'database.refusal.buttonCellNotWritable',
  /** A property's own config: its options, its formula, its rollup, its number format. */
  selectOptionCapReached: 'database.refusal.selectOptionCapReached',
  selectOptionNotValid: 'database.refusal.selectOptionNotValid',
  formulaTextTooLong: 'database.refusal.formulaTextTooLong',
  rollupNeedsRelation: 'database.refusal.rollupNeedsRelation',
  aggregationNeedsTarget: 'database.refusal.aggregationNeedsTarget',
  decimalsOutOfRange: 'database.refusal.decimalsOutOfRange',
  currencyCodeShape: 'database.refusal.currencyCodeShape',
  currencyCodeMissing: 'database.refusal.currencyCodeMissing',
  /** A button property's config. */
  buttonLabelTooLong: 'database.refusal.buttonLabelTooLong',
  buttonActionUnknown: 'database.refusal.buttonActionUnknown',
  buttonNeedsUrlTemplate: 'database.refusal.buttonNeedsUrlTemplate',
  urlTemplateTooLong: 'database.refusal.urlTemplateTooLong',
  buttonNeedsAutomation: 'database.refusal.buttonNeedsAutomation',
  buttonNeedsTemplate: 'database.refusal.buttonNeedsTemplate',
  confirmTextTooLong: 'database.refusal.confirmTextTooLong',
  /** A title cell cleared to nothing. */
  titleCannotBeEmpty: 'database.refusal.titleCannotBeEmpty',
} as const
