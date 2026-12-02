
const MODEL = "@cf/black-forest-labs/flux-2-klein-9b";

function corsHeaders(request) {
  const origin = request.headers.get("Origin") || "";

  const allowed =
    origin === "https://setayesharian59-sys.github.io" ||
    origin === "https://huggingface.co" ||
    /^https:\/\/[a-z0-9-]+\.hf\.space$/.test(origin);

  const headers = {
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };

  if (allowed) {
    headers["Access-Control-Allow-Origin"] = origin;
  }

  return { headers, allowed };
}

function json(data, status, headers) {
  return Response.json(data, { status, headers });
}

export default {
  async fetch(request, env) {
    const { headers, allowed } = corsHeaders(request);
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === "OPTIONS") {
      if (!allowed && request.headers.has("Origin")) {
        return new Response(null, { status: 403, headers });
      }

      return new Response(null, { status: 204, headers });
    }

    if (request.headers.has("Origin") && !allowed) {
      return json({ error: "Origin not allowed." }, 403, headers);
    }

    if (request.method === "GET" && path === "/health") {
      return json(
        { status: "HUMANITY AI ENGINE is ready" },
        200,
        headers
      );
    }

    if (request.method === "GET" && path === "/") {
      return json(
        { status: "HUMANITY AI ENGINE is ready" },
        200,
        headers
      );
    }

    if (path !== "/generate") {
      return json({ error: "Route not found." }, 404, headers);
    }

    if (request.method !== "POST") {
      return json({ error: "Method not allowed." }, 405, headers);
    }

    try {
      if (!env.AI) {
        throw new Error("Workers AI binding is missing.");
      }

      const incoming = await request.formData();
      const prompt = incoming.get("prompt");

      if (
        typeof prompt !== "string" ||
        !prompt.trim() ||
        prompt.length > 2048
      ) {
        return json(
          { error: "Please enter a valid prompt." },
          400,
          headers
        );
      }

      const width = Math.max(
        256,
        Math.min(1920, parseInt(incoming.get("width") || "1024", 10))
      );

      const height = Math.max(
        256,
        Math.min(1920, parseInt(incoming.get("height") || "768", 10))
      );

      const aiForm = new FormData();

      aiForm.append("prompt", prompt.trim());
      aiForm.append("width", String(width));
      aiForm.append("height", String(height));

      let imageCount = 0;

      for (let i = 0; i < 4; i++) {
        const key = `input_image_${i}`;
        const file = incoming.get(key);

        if (
          file &&
          typeof file !== "string" &&
          typeof file.arrayBuffer === "function"
        ) {
          if (!file.type.startsWith("image/")) {
            return json(
              { error: "Reference files must be images." },
              400,
              headers
            );
          }

          if (file.size > 8 * 1024 * 1024) {
            return json(
              { error: "A reference image is too large." },
              400,
              headers
            );
          }

          aiForm.append(key, file, file.name || `${key}.jpg`);
          imageCount++;
        }
      }

      const aiRequest = new Response(aiForm);

      const result = await env.AI.run(MODEL, {
        multipart: {
          body: aiRequest.body,
          contentType: aiRequest.headers.get("content-type")
        }
      });

      if (!result || !result.image) {
        throw new Error("The AI model returned no image.");
      }

      let base64 = result.image;

      if (base64.startsWith("data:")) {
        base64 = base64.split(",")[1];
      }

      const binary = atob(base64);
      const bytes = Uint8Array.from(
        binary,
        character => character.charCodeAt(0)
      );

      return new Response(bytes, {
        status: 200,
        headers: {
          ...headers,
          "Content-Type": "image/jpeg",
          "Cache-Control": "no-store"
        }
      });

    } catch (error) {
      console.error("Image generation error:", error);

      return json(
        { error: "Image generation failed. Check Workers AI settings and model availability." },
        500,
        headers
      );
    }
  }
};
