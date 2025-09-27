import { useState } from "react";

export default function ExtractForm() {
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const [details, setDetails] = useState(null);
  const [downloadUrl, setDownloadUrl] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!image) {
      setError("⚠️ Please upload an image to extract patient data.");
      return;
    }

    setError("");
    setDetails(null);
    setDownloadUrl(null);

    const formData = new FormData();
    formData.append("image", image);

    try {
      setIsProcessing(true);

      const token = localStorage.getItem("authToken");
      if (!token) {
        setError("No authentication token found. Please log in.");
        setIsProcessing(false);
        return;
      }

      const res = await fetch("http://127.0.0.1:5000/extract", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const json = await res.json();

      if (json.status === "success" && json.data) {
        setDetails(json.data);
        setDownloadUrl(json.downloadUrl || null);
      } else {
        setError(json.message || "❌ No patient data extracted.");
      }
    } catch (err) {
      setError("❌ Failed to connect to the server.");
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  const formatLabel = (label) =>
    label.replace(/([A-Z])/g, " $1").replace(/^./, (str) => str.toUpperCase());

  const formatValue = (value) => {
    if (value === undefined || value === null || value === "") return "N/A";
    if (/^\d{4}-\d{2}-\d{2}/.test(value)) return new Date(value).toDateString();
    return value;
  };

  const renderDetails = () => {
    if (!details) return null;

    const { patientName, patientId, dob, gender, diagnosis, doctor, hospital, extractedAt, ...other } = details;

    return (
      <div className="patient-card">
        <h3>🩺 Extracted Patient Record</h3>

        <section>
          <h4>👤 Patient Information</h4>
          <p><strong>Name:</strong> {formatValue(patientName)}</p>
          <p><strong>ID:</strong> {formatValue(patientId)}</p>
          <p><strong>Date of Birth:</strong> {dob ? new Date(dob).toDateString() : "N/A"}</p>
          <p><strong>Gender:</strong> {formatValue(gender)}</p>
        </section>

        <section>
          <h4>📋 Medical Details</h4>
          <p><strong>Diagnosis:</strong> {formatValue(diagnosis)}</p>
          <p><strong>Doctor:</strong> {formatValue(doctor)}</p>
          <p><strong>Hospital:</strong> {formatValue(hospital)}</p>
        </section>

        <section>
          <h4>🗂 Metadata</h4>
          <p><strong>Extracted At:</strong> {extractedAt ? new Date(extractedAt).toLocaleString() : "N/A"}</p>
        </section>

        {Object.keys(other || {}).length > 0 && (
          <section>
            <h4>📑 Additional Data</h4>
            <ul>
              {Object.entries(other).map(([key, value]) => (
                <li key={key}>
                  <strong>{formatLabel(key)}:</strong> {formatValue(value)}
                </li>
              ))}
            </ul>
          </section>
        )}

        {downloadUrl && (
          <a href={downloadUrl} className="download-btn" target="_blank" rel="noopener noreferrer" download>
            ⬇️ Download Extracted Image
          </a>
        )}
      </div>
    );
  };

  return (
    <div className="extract-container">
      <form className="form" onSubmit={handleSubmit}>
        <label>
          Select Image:
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files[0];
              setImage(file);
              if (file) setPreview(URL.createObjectURL(file));
            }}
          />
        </label>

        {error && <p className="error-msg">{error}</p>}

        <button type="submit" className="submit-btn" disabled={isProcessing}>
          {isProcessing ? "Processing..." : "📤 Extract Patient Data"}
        </button>
      </form>

      {/* Image Preview */}
      {preview && (
        <div className="preview-box">
          <h4>🖼️ Image Preview</h4>
          <img src={preview} alt="Uploaded" className="preview-img" />
        </div>
      )}

      {/* Extracted Details */}
      {renderDetails()}
    </div>
  );
}
