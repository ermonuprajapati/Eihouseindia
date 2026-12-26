const SERVER_TIMESTAMP_SENTINEL = Symbol.for('eihouse.firestore.serverTimestamp');
const DELETE_FIELD_SENTINEL = Symbol.for('eihouse.firestore.deleteField');

export type FieldValueSentinel =
  | { readonly [SERVER_TIMESTAMP_SENTINEL]: true }
  | { readonly [DELETE_FIELD_SENTINEL]: true };

export const FieldValue = {
  serverTimestamp(): FieldValueSentinel {
    return { [SERVER_TIMESTAMP_SENTINEL]: true };
  },
  delete(): FieldValueSentinel {
    return { [DELETE_FIELD_SENTINEL]: true };
  },
};

export function isServerTimestamp(val: unknown): boolean {
  return Boolean(val && typeof val === 'object' && SERVER_TIMESTAMP_SENTINEL in val);
}

export function isDeleteField(val: unknown): boolean {
  return Boolean(val && typeof val === 'object' && DELETE_FIELD_SENTINEL in val);
}
