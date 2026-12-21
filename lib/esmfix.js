// Guard: abaikan definisi ulang __esModule yang sudah true (cegah "Cannot redefine property: __esModule")
const one = Object.defineProperty
const many = Object.defineProperties
const set = (o) => { try { return o?.__esModule === true } catch { return false } }
Object.defineProperty = function (o, k, d) {
  if (k === '__esModule' && set(o)) return o
  return one(o, k, d)
}
Object.defineProperties = function (o, props) {
  if (props && Object.prototype.hasOwnProperty.call(props, '__esModule') && set(o)) {
    const { __esModule, ...rest } = props
    return many(o, rest)
  }
  return many(o, props)
}
const reflect = Reflect.defineProperty
Reflect.defineProperty = (o, k, d) => (k === '__esModule' && set(o) ? true : reflect(o, k, d))
