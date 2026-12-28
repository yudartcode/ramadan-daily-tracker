export default function DoaFailed({ retry }: { retry: () => void }) {
  return (
    <p role="alert" className="text-sm">
      Doa belum bisa dimuat. Periksa koneksi internet.{" "}
      <button className="font-medium text-primary underline" onClick={retry}>Coba lagi</button>
    </p>
  );
}
