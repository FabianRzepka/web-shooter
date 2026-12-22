import { MeshoptEncoder } from "meshoptimizer/encoder";

await MeshoptEncoder.ready;

// Each accessor owns one tightly packed view. Preserve the float bits,
// index order and sleeve/mask vertex order across compression.
export function packOperator(file) {
  const size = file.readUInt32LE(12);
  const doc = JSON.parse(file.subarray(20,20+size));
  const bin = file.subarray(28+size);
  const chunks = [];
  let offset = 0;
  for (const accessor of doc.accessors) {
    const view = doc.bufferViews[accessor.bufferView];
    const stride = view.byteLength/accessor.count;
    const source = bin.subarray(view.byteOffset,view.byteOffset+view.byteLength);
    // Single-byte print masks already compress well with gzip.
    let bytes = source;
    if (stride === 1) view.byteOffset=offset;
    else {
      const mode = view.target === 34963 ? "INDICES" : "ATTRIBUTES";
      bytes = MeshoptEncoder.encodeGltfBuffer(Uint8Array.from(source),accessor.count,stride,mode);
      view.buffer=1;
      view.extensions={EXT_meshopt_compression:{
        buffer:0, byteOffset:offset, byteLength:bytes.length, byteStride:stride,
        count:accessor.count, mode
      }};
    }
    const pad=Buffer.alloc((-bytes.length)&3);
    chunks.push(bytes,pad);
    offset+=bytes.length+pad.length;
  }
  doc.extensionsUsed=doc.extensionsRequired=["EXT_meshopt_compression"];
  doc.buffers=[{byteLength:offset},{byteLength:bin.length,extensions:{EXT_meshopt_compression:{fallback:true}}}];
  const json=Buffer.from(JSON.stringify(doc));
  const head=Buffer.concat([json,Buffer.alloc((-json.length)&3,32)]);
  const header=Buffer.from(file.subarray(0,20));
  header.writeUInt32LE(28+head.length+offset,8);
  header.writeUInt32LE(head.length,12);
  const binary=Buffer.from(file.subarray(20+size,28+size));
  binary.writeUInt32LE(offset,0);
  return Buffer.concat([header,head,binary,...chunks]);
}
