import React from 'react'
import { PROPERTY_TYPES } from '@learning-hub/core/databases/index'
import './databases-lane-catalogs'

/** The add-property type choices, labelled from the catalog; `title` is not addable. */
export function PropertyTypeOptions({ t }: { t: (key: string) => string }) {
  return (
    <>
      {PROPERTY_TYPES.filter((type) => type !== 'title').map((type) => (
        <option key={type} value={type}>
          {t(`database.workspace.propertyType.${type}`)}
        </option>
      ))}
    </>
  )
}
