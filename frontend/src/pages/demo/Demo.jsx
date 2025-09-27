import { useState } from "react";
import EmbedForm from "../../components/EmbedForm";
import ExtractForm from "../../components/ExtractForm";
import Results from "../../components/Results";
import "./Demo.css";

export default function Demo() {
  const [activeTab, setActiveTab] = useState("embed");
  const [results, setResults] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setResults(null);
    setIsProcessing(false);
  };

  return (
    <div className="demo-app">
      <div className="demo-container">
        <header className="demo-header">
          <h1 className="demo-title">
            <span className="title-icon">🛡️</span>
            Medical Steganography Tool
          </h1>
          <p className="demo-subtitle">
            Secure HIPAA-compliant solution for embedding & extracting patient
            data in medical images
          </p>
        </header>

        <main className="demo-main">
          <div className="tabs-wrapper">
            <div className="tabs-container">
              <div className="tabs">
                <button
                  className={`tab-button ${
                    activeTab === "embed" ? "active" : ""
                  }`}
                  onClick={() => handleTabChange("embed")}
                >
                  🖼️ Embed Data
                </button>
                <button
                  className={`tab-button ${
                    activeTab === "extract" ? "active" : ""
                  }`}
                  onClick={() => handleTabChange("extract")}
                >
                  🔍 Extract Data
                </button>
              </div>
            </div>
          </div>

          <div className="content-wrapper">
            <div className="tab-content">
              {isProcessing ? (
                <div className="processing-state">
                  <div className="spinner"></div>
                  <p className="processing-text">
                    {activeTab === "embed"
                      ? "Embedding data..."
                      : "Extracting data..."}
                  </p>
                </div>
              ) : activeTab === "embed" ? (
                <EmbedForm
                  setResults={setResults}
                  setIsProcessing={setIsProcessing}
                />
              ) : (
                <ExtractForm
                  setResults={setResults}
                  setIsProcessing={setIsProcessing}
                />
              )}
            </div>

            {results && (
              <div className="results-section">
                <Results data={results} />
                <div className="action-buttons">
                  <button
                    className="action-button clear-btn"
                    onClick={() => setResults(null)}
                  >
                    Clear Results
                  </button>
                  {activeTab === "embed" &&
                    results.downloadUrl &&
                    results.status === "success" && (
                      <a
                        href={results.downloadUrl}
                        download="secured_medical_image.png"
                        className="action-button download-btn"
                      >
                        Download Image
                      </a>
                    )}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
