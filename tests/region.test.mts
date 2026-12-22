// Pruebas de la regla de regiones para la analítica. Ejecutar con: npm test
import { analyticsAllowedFor, parseTraceLoc, EEA_UK } from '../src/scripts/region.ts';
import { check } from './helpers/check.mts';

// 1) Los 27 Estados miembros + EEE + Reino Unido están excluidos
const EU27 = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE'.split(' ');
check(
    'UE-27 completa excluida',
    EU27.filter((c) => analyticsAllowedFor(c)),
    [],
);
check(
    'EEE (IS, LI, NO) excluido',
    ['IS', 'LI', 'NO'].filter((c) => analyticsAllowedFor(c)),
    [],
);
check('Reino Unido (GB) excluido', analyticsAllowedFor('GB'), false);
check(
    'regiones de ultramar francesas y Åland excluidas',
    ['GP', 'MQ', 'GF', 'RE', 'YT', 'AX'].filter((c) => analyticsAllowedFor(c)),
    [],
);
check(
    'Suiza, Gibraltar y dependencias de la Corona excluidas',
    ['CH', 'GI', 'JE', 'GG', 'IM'].filter((c) => analyticsAllowedFor(c)),
    [],
);
check('tamaño del conjunto', EEA_UK.size, 27 + 6 + 3 + 1 + 5);

// 2) Mercados objetivo permitidos
check(
    'PE BR ID MX CO AR CL IN US permitidos',
    ['PE', 'BR', 'ID', 'MX', 'CO', 'AR', 'CL', 'IN', 'US'].every((c) => analyticsAllowedFor(c)),
    true,
);

// 3) Falla cerrado ante datos desconocidos o raros
check('null no permitido', analyticsAllowedFor(null), false);
check('undefined no permitido', analyticsAllowedFor(undefined), false);
check('vacío no permitido', analyticsAllowedFor(''), false);
check('XX (desconocido) no permitido', analyticsAllowedFor('XX'), false);
check('T1 (Tor) no permitido', analyticsAllowedFor('T1'), false);
check('basura no permitida', analyticsAllowedFor('PERU'), false);
check('minúsculas se normalizan (de → excluido)', analyticsAllowedFor('de'), false);
check('minúsculas se normalizan (pe → permitido)', analyticsAllowedFor('pe'), true);

// 4) Lectura de /cdn-cgi/trace
const trace =
    'fl=123\nh=foldyo.com\nip=203.0.113.9\nts=1.2\nvisit_scheme=https\nuag=Mozilla\ncolo=LIM\nsliver=none\nhttp=http/2\nloc=PE\ntls=TLSv1.3\n';
check('parseTraceLoc con loc=PE', parseTraceLoc(trace), 'PE');
check('parseTraceLoc con CRLF', parseTraceLoc('a=1\r\nloc=DE\r\nb=2\r\n'), 'DE');
check('parseTraceLoc sin loc', parseTraceLoc('a=1\nb=2\n'), null);
check('parseTraceLoc con html (404)', parseTraceLoc('<html><body>Not Found loc=PE</body></html>'), null);
check('parseTraceLoc vacío', parseTraceLoc(''), null);
check('flujo completo PE → permitido', analyticsAllowedFor(parseTraceLoc(trace)), true);
check('flujo completo 404 → no permitido', analyticsAllowedFor(parseTraceLoc('<html>404</html>')), false);
