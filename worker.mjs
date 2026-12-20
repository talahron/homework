// workerd treats every public module export as a possible handler. Keep
// app.mjs's test helpers and schema string out of the Worker entry module.
export { default } from './app.mjs';
