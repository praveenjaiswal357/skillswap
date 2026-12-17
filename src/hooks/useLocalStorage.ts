import { useEffect, useState } from 'react'
import { readStoredValue, seedStoredValueIfMissing, writeStoredValue } from '../services/storage'
import type { StorageValidator } from '../services/storage'

export function useLocalStorage<T>(key: string, initialValue: T, validate?: StorageValidator<T>) {
  const [value, setValue] = useState<T>(() => readStoredValue(key, initialValue, validate))
  const [writeRevision, setWriteRevision] = useState(0)

  useEffect(() => {
    seedStoredValueIfMissing(key, initialValue)
  }, [key, initialValue])

  useEffect(() => {
    if (writeRevision > 0) writeStoredValue(key, value)
  }, [key, value, writeRevision])

  const updateValue = (nextValue: T | ((current: T) => T)) => {
    setValue((current) => typeof nextValue === 'function'
      ? (nextValue as (current: T) => T)(current)
      : nextValue)
    setWriteRevision((revision) => revision + 1)
  }

  return [value, updateValue] as const
}
