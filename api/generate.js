
export const config = {
  maxDuration: 60
};

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", process.env.ALLOWED_ORIGIN || "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "POST method required" });
  }

  try {
    const { festival, year } = req.body || {};

    if (!festival || !Number.isInteger(Number(year))) {
      return res.status(400).json({
        error: "Festival name and year are required."
      });
    }

    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({
        error: "OPENAI_API_KEY is not configured."
      });
    }

    const prompt = `
Create five different photorealistic HD photographs
for the ${String(festival).slice(0, 100)} festival in ${Number(year)}.

Show authentic festival celebrations, decorations,
traditions, people, cultural atmosphere and beautiful scenes.

Every image must be different.
Professional photography, realistic details, natural lighting.
No text, no watermark, no logos, no collage.
`;

    const response = await fetch(
      "https://api.openai.com/v1/images/generations",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "gpt-image-2.5-flare",
          prompt,
          n: 5,
          size: "1024x1024",
          quality: "low",
          output_format: "jpeg",
          output_compression: 50
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: result.error?.message || "Image generation failed."
      });
    }

    const images = (result.data || [])
      .filter(item => item.b64_json)
      .map(item => "data:image/jpeg;base64," + item.b64_json);

    return res.status(200).json({
      images,
      source: "openai",
      festival,
      year
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message || "Server error"
    });
  }
}
