// Cada check() es una prueba de node:test. Compara como JSON (igual que antes de migrar):
// undefined y las propiedades ausentes cuentan igual, y Map/Set no se comparan por contenido.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const asJson = (v: unknown) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

export function check(label: string, got: unknown, want: unknown) {
    test(label, () => assert.deepStrictEqual(asJson(got), asJson(want)));
}
