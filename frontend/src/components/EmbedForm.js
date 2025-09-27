import { useState } from "react";

export default function EmbedForm({ setResults, setIsProcessing }) {
  const [image, setImage] = useState(null);
  const [data, setData] = useState("");
  const [downloadUrl, setDownloadUrl] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!image || !data.trim()) {
      alert("Please provide both an image and patient data.");
      return;
    }

    let parsedData;
    try {
      parsedData = JSON.parse(data); // validate JSON before sending
    } catch (err) {
      alert("Patient data must be valid JSON.");
      return;
    }

    const formData = new FormData();
    formData.append("image", image);
    formData.append("data", JSON.stringify(parsedData));

    try {
      setIsProcessing(true);

      const token = localStorage.getItem("authToken");
      if (!token) {
        setResults({
          type: "embed",
          status: "error",
          message: "Authentication token not found. Please log in again.",
          data: null,
          downloadUrl: null,
        });
        return;
      }

      const res = await fetch("http://127.0.0.1:5000/embed", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText || "Server responded with an error");
      }

      const json = await res.json();
      setResults(json);

      // Save the download URL from backend
      if (json.status === "success" && json.downloadUrl) {
        setDownloadUrl(json.downloadUrl);
      }

    } catch (err) {
      console.error("EmbedForm Error:", err);
      setResults({
        type: "embed",
        status: "error",
        message: err.message || "Failed to connect to server",
        data: null,
        downloadUrl: null,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = async () => {
    if (!downloadUrl) return;

    try {
      const token = localStorage.getItem("authToken");
      const res = await fetch(downloadUrl, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) throw new Error("Failed to download file");

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = "secured_medical_image.png"; // customize filename
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert("❌ Failed to download file: " + err.message);
    }
  };

  return (
    <div className="embed-container">
      <form className="form" onSubmit={handleSubmit}>
        <label>
          Select Image:
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setImage(e.target.files[0])}
            required
          />
        </label>

        <label>
          Patient Data (JSON format):
          <textarea
            rows="6"
            value={data}
            onChange={(e) => setData(e.target.value)}
            placeholder={`Example: {"patientName":"John Doe","age":30,"diagnosis":"Flu"}`}
            required
          ></textarea>
        </label>

        <button type="submit" className="submit-btn" disabled={setIsProcessing}>
          {setIsProcessing ? "Processing..." : "Embed Data"}
        </button>
      </form>

      {/* Download button */}
      {downloadUrl && (
        <button onClick={handleDownload} className="download-btn">
          ⬇️ Download Embedded Image
        </button>
      )}
    </div>
  );
}
