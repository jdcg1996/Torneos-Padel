export const SCHEMA_VERSION = 1;
export const STATES = ['borrador','proximo','activo','finalizado'];
export const isLocal = () => typeof location !== 'undefined' && ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
export const defaults = Object.freeze({maxPartidosDiarios:2,formato:'mejorDeTres',tercerSet:'superTieBreak'});
