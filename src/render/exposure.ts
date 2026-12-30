// Long exposures keep the image in offscreen render targets. Let the GPU
// finish one batch before queuing another, without blocking the browser or
// reading pixels back. Only the final sample needs the display framebuffer.
export const batchSize = 8;

export async function finishBatch(gl: WebGL2RenderingContext, signal?: AbortSignal) {
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!fence) throw new Error('Could not queue graphics work.');
  try {
    gl.flush();
    for (;;) {
      await new Promise<void>(resolve => setTimeout(resolve, 8));
      signal?.throwIfAborted();
      if (gl.isContextLost()) throw new Error('Graphics context lost.');
      const state = gl.clientWaitSync(fence, 0, 0);
      if (state === gl.WAIT_FAILED) throw new Error('The graphics work did not finish.');
      if (state !== gl.TIMEOUT_EXPIRED) return;
    }
  } finally {
    gl.deleteSync(fence);
  }
}
