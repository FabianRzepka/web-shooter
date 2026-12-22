export async function unpackGLB(encoded) {
  let stream;
  if (typeof encoded === "string") {
    const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
    stream = new Blob([bytes]).stream();
  } else {
    const response = await fetch(encoded.url);
    if (!response.ok) throw new Error(encoded.url + " returned " + response.status);
    stream = response.body;
  }
  return new Response(stream.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}
