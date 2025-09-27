import { Link } from 'react-router-dom';
import './Home.css';

export default function Home() {
  return (
    <div className="home-container">
      <div className="hero-section">
        <div className="hero-content">
          <h1 className="hero-title">Secure Medical Records Steganography</h1>
          <p className="hero-subtitle">Protecting patient confidentiality through advanced image-based data embedding</p>
          
          <div className="cta-container">
            <Link to="/Demo" className="cta-button primary">Explore Activities</Link>
            <Link to="/learn-more" className="cta-button secondary">Learn More</Link>
          </div>
        </div>
      </div>

      <div className="features-section">
        <h2 className="section-title">Key Features</h2>
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">🔒</div>
            <h3>HIPAA Compliant</h3>
            <p>Meets all healthcare data protection standards</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">🖼️</div>
            <h3>Lossless Embedding</h3>
            <p>Preserves original image quality while storing data</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">⚡</div>
            <h3>Fast Processing</h3>
            <p>Quick embedding and extraction of medical records</p>
          </div>
        </div>
      </div>

      <div className="how-it-works">
        <h2 className="section-title">How It Works</h2>
        <div className="steps-container">
          <div className="step">
            <div className="step-number">1</div>
            <p>Upload medical images (DICOM, PNG, JPEG)</p>
          </div>
          <div className="step">
            <div className="step-number">2</div>
            <p>Enter patient data to embed securely</p>
          </div>
          <div className="step">
            <div className="step-number">3</div>
            <p>Download protected image with embedded records</p>
          </div>
        </div>
      </div>
    </div>
  );
}