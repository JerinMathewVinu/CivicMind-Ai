import { reportEvents } from "@/lib/events";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const responseStream = new TransformStream();
  const writer = responseStream.writable.getWriter();
  const encoder = new TextEncoder();

  const sendEvent = (event, data) => {
    try {
      writer.write(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
    } catch (e) {
      console.error("Error writing SSE packet:", e.message);
    }
  };

  // 15 seconds keep-alive heartbeat
  const keepAliveInterval = setInterval(() => {
    try {
      writer.write(encoder.encode(": keepalive\n\n"));
    } catch (e) {
      clearInterval(keepAliveInterval);
    }
  }, 15000);

  const handleUpdate = (payload) => {
    sendEvent("message", payload);
  };

  reportEvents.on("update", handleUpdate);

  request.signal.addEventListener("abort", () => {
    clearInterval(keepAliveInterval);
    reportEvents.off("update", handleUpdate);
    try {
      writer.close();
    } catch (e) {
      // Stream already closed
    }
  });

  return new Response(responseStream.readable, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
    },
  });
}
