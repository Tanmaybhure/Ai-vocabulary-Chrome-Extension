const BACKEND_URL = "http://localhost:8080/api/chat";

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "FETCH_MEANING") {
    fetchFromBackend(message.word)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(err  => sendResponse({ success: false, error: err.message }));
    return true;
  }
});

async function fetchFromBackend(word) {
  const res = await fetch(BACKEND_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages: [
        {
          role: "user",
          content: `Give me the meaning of the word "${word}".
            Respond ONLY in this exact JSON format, no extra text:
            {
              "meaning": "clear dictionary meaning here",
              "Example": "explain it in very simple example",
              "synonyms": ["word1", "word2", "word3"],
              "antonyms": ["word1", "word2", "word3"]
            }`
        }
      ]
    })
  });

  if (!res.ok) throw new Error(`Server returned ${res.status}`);

  const data = await res.json();
  if (!data.success) throw new Error(data.error || "Backend error");

  const cleaned = data.reply
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    return { meaning: data.reply, Example: "", synonyms: [], antonyms: [] };
  }
}