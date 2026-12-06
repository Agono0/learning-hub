'use client'

import React, { useState } from 'react'
import { TextField, TextArea, SelectField } from '@/ui/Field'
import { Tabs } from '@/ui/Tabs'
import { KeyboardNavGroup } from '@/ui/KeyboardNavGroup'
import { ErrorSummary } from '@/ui/ErrorSummary'
import { counted } from '@/components/diagnostics/counted'

/** Bilingual summary title with a real plural per language, never `${n} errors`. */
export function fixtureErrorTitle(n: number): string {
  return `${counted('{n, plural, one {# error} other {# errors}}', 'en', n)} / ${counted(
    '{n, plural, zero {لا أخطاء} one {خطأ واحد} two {خطآن} few {# أخطاء} many {# خطأً} other {# خطأ}}',
    'ar',
    n,
  )}`
}

/** Deterministic, local-only test surface. It never reads or writes user records. */
export function ControlAccessibilityFixture() {
  const [direction, setDirection] = useState<'ltr' | 'rtl'>('ltr')
  const [value, setValue] = useState('first')
  const [name, setName] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [removed, setRemoved] = useState(false)
  const [allDisabled, setAllDisabled] = useState(false)
  const [large, setLarge] = useState(false)
  const tabs = [
    { key: 'first', label: 'الأول First' },
    { key: 'disabled', label: 'غير متاح Disabled', disabled: true },
    ...(!removed ? [{ key: 'middle', label: 'الثاني Second' }] : []),
    { key: 'last', label: 'الأخير Last' },
  ].map((item) => ({ ...item, disabled: allDisabled || item.disabled }))
  const tools = tabs.map((item) => ({ id: item.key, label: item.label, disabled: item.disabled }))
  const errors =
    attempt > 0 && !name.trim()
      ? [{ fieldId: 'fixture-name', message: 'اكتب الاسم / Enter a name' }]
      : []
  return (
    <div
      className="mx-auto max-w-4xl space-y-6 p-4 pb-28"
      dir={direction}
      style={large ? { fontSize: '200%' } : undefined}
    >
      <h1 className="text-2xl font-semibold">Shared control accessibility fixture</h1>
      <p>Development only. Partial control coverage, not an accessibility certification.</p>
      <div className="flex flex-wrap gap-2">
        <button
          className="btn-ghost"
          onClick={() => setDirection(direction === 'ltr' ? 'rtl' : 'ltr')}
        >
          Switch direction
        </button>
        <button className="btn-ghost" onClick={() => setRemoved(!removed)}>
          Toggle middle item
        </button>
        <button className="btn-ghost" onClick={() => setAllDisabled(!allDisabled)}>
          Toggle all disabled
        </button>
        <button className="btn-ghost" onClick={() => setLarge(!large)}>
          Toggle large text
        </button>
      </div>
      <section className="panel min-w-0 space-y-3" aria-label="Tabs contract">
        <p>Left/Right follow visual direction. Home/End use logical first/last. Tab leaves once.</p>
        <button className="btn-ghost">Before tabs</button>
        <Tabs items={tabs} value={value} onChange={setValue} label="Arabic and English tabs" />
        <button className="btn-ghost">After tabs</button>
        <p role="status">Selected: {value}</p>
      </section>
      <section className="panel min-w-0 space-y-3" aria-label="Toolbar contract">
        <KeyboardNavGroup
          items={tools}
          ariaLabel="Arabic and English toolbar"
          className="flex flex-wrap gap-2"
        >
          {({ getItemProps }) =>
            tools.map((item, index) => (
              <button
                key={item.id}
                className="btn-ghost"
                disabled={item.disabled}
                {...getItemProps(index)}
              >
                {item.label}
              </button>
            ))
          }
        </KeyboardNavGroup>
      </section>
      <form
        noValidate
        className="panel space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          setAttempt((previous) => previous + 1)
        }}
      >
        <ErrorSummary attempt={attempt} errors={errors} title={fixtureErrorTitle(errors.length)} />
        <p id="fixture-external">External description stays associated.</p>
        <TextField
          id="fixture-name"
          label="الاسم / Name"
          required
          requiredLabel="مطلوب / required"
          hint="اكتب بالعربية أو الإنجليزية / Arabic or English"
          error={errors[0]?.message}
          aria-describedby="fixture-external"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <TextArea
          id="fixture-mixed"
          label="نص مختلط / Mixed text"
          defaultValue="مراجعة chapter 12 https://example.test"
          hint="Direction follows the first strong character. Text is not rewritten."
        />
        <TextField id="fixture-code" label="Code (explicit LTR)" dir="ltr" defaultValue="x = 2" />
        <SelectField
          id="fixture-select"
          label="اللغة / Language"
          hint="Native select inherits interface direction"
        >
          <option>العربية</option>
          <option>English</option>
        </SelectField>
        <button type="submit" className="btn">
          Validate fixture
        </button>
        {attempt > 0 && !errors.length && <p role="status">Fixture valid. No data submitted.</p>}
      </form>
    </div>
  )
}
