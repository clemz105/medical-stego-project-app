export default function Results({ data }) {
  if (!data) return <p>No results available yet.</p>;

  const { type, status, message, data: details, downloadUrl } = data;

  // Format helper
  const formatLabel = (label) =>
    label.replace(/([A-Z])/g, " $1").replace(/^./, (str) => str.toUpperCase());

  const formatValue = (value) => {
    if (!value) return "N/A";
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return new Date(value).toDateString();
    }
    return value;
  };

  // Organize sections if it's patient data
  const renderPatientData = () => {
    if (!details) return null;

    const {
      patientName,
      patientId,
      dob,
      gender,
      diagnosis,
      doctor,
      hospital,
      extractedAt,
      ...other
    } = details;

    return (
      <div className="patient-card">
        <h3>🩺 Extracted Patient Record</h3>

        <section>
          <h4>👤 Patient Information</h4>
          <p><strong>Name:</strong> {patientName || "N/A"}</p>
          <p><strong>ID:</strong> {patientId || "N/A"}</p>
          <p><strong>Date of Birth:</strong> {dob ? new Date(dob).toDateString() : "N/A"}</p>
          <p><strong>Gender:</strong> {gender || "N/A"}</p>
        </section>

        <section>
          <h4>📋 Medical Details</h4>
          <p><strong>Diagnosis:</strong> {diagnosis || "N/A"}</p>
          <p><strong>Doctor:</strong> {doctor || "N/A"}</p>
          <p><strong>Hospital:</strong> {hospital || "N/A"}</p>
        </section>

        <section>
          <h4>🗂 Metadata</h4>
          <p><strong>Extracted At:</strong> {extractedAt ? new Date(extractedAt).toLocaleString() : "N/A"}</p>
        </section>

        {Object.keys(other).length > 0 && (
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
          <a href={downloadUrl} className="download-btn" download>
            ⬇️ Download Extracted Data
          </a>
        )}
      </div>
    );
  };

  return (
    <div className="results-card">
      <h3>Result ({type})</h3>
      <p>
        <strong>Status:</strong> {status}
      </p>
      <p>
        <strong>Message:</strong> {message}
      </p>

      {/* If patient data exists, render it nicely */}
      {details ? renderPatientData() : <p>No extracted data available.</p>}
    </div>
  );
}
