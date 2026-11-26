export function IdOperacion({ valor }: { valor: string }) {
  return <input type="hidden" name="id_operacion" value={valor} />;
}
