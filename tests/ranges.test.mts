// Pruebas de los rangos de la interfaz de Dividir. Ejecutar con: npm test
import { formatRanges, groupOf, parseRangesLoose, togglePage, type Group } from '../src/tools/split/ranges.ts';
import { check } from './helpers/check.mts';

// Lectura tolerante mientras se escribe
check('rangos normales', parseRangesLoose('1-3, 5, 8-10', 12), {
    groups: [
        [1, 3],
        [5, 5],
        [8, 10],
    ],
    invalid: 0,
});
check('ignora vacíos, cuenta basura', parseRangesLoose('1-2, x, , 4', 12), {
    groups: [
        [1, 2],
        [4, 4],
    ],
    invalid: 1,
});
check('fuera del documento es inválido (el motor lo rechazaría)', parseRangesLoose('10-20, 30, 12', 12), {
    groups: [[12, 12]],
    invalid: 2,
});
check('"8-" a medio escribir cuenta como 8', parseRangesLoose('8-', 12), { groups: [[8, 8]], invalid: 0 });
check('rango al revés es inválido', parseRangesLoose('5-2', 12), { groups: [], invalid: 1 });
check('página 0 es inválida', parseRangesLoose('0', 12), { groups: [], invalid: 1 });
check(
    'formato',
    formatRanges([
        [1, 3],
        [5, 5],
    ]),
    '1-3, 5',
);

// Clic en una página
const g: Group[] = [
    [1, 3],
    [6, 8],
];
check('añadir suelta', togglePage(g, 10), [
    [1, 3],
    [6, 8],
    [10, 10],
]);
check('añadir suelta en su sitio', togglePage([[6, 8]], 2), [
    [2, 2],
    [6, 8],
]);
check('pegar al final de un grupo', togglePage(g, 4), [
    [1, 4],
    [6, 8],
]);
check('pegar al inicio de un grupo', togglePage(g, 5), [
    [1, 3],
    [5, 8],
]);
check(
    'unir dos grupos',
    togglePage(
        [
            [1, 3],
            [5, 6],
        ],
        4,
    ),
    [[1, 6]],
);
check('quitar extremo', togglePage(g, 1), [
    [2, 3],
    [6, 8],
]);
check('quitar del medio parte el grupo', togglePage(g, 7), [
    [1, 3],
    [6, 6],
    [8, 8],
]);
check('quitar grupo de una página', togglePage([[5, 5]], 5), []);
check(
    'respeta grupos contiguos escritos a mano',
    togglePage(
        [
            [1, 2],
            [3, 4],
        ],
        6,
    ),
    [
        [1, 2],
        [3, 4],
        [6, 6],
    ],
);
check('groupOf', [groupOf(g, 2), groupOf(g, 5), groupOf(g, 8)], [0, -1, 1]);
