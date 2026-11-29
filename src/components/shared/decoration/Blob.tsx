export type BlobProps = {
  color: string;
  size: string;
  position: string;
  shape: string;
  blur?: string;
};

const Blob = ({ color, size, position, shape, blur }: BlobProps) => (
  <div
    aria-hidden="true"
    className={`pointer-events-none absolute -z-10 opacity-40 ${size} ${position} ${color} ${blur ?? ""}`}
    style={{ borderRadius: shape }}
  />
);

export default Blob;
