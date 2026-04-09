import React, { useState, useEffect, useRef } from 'react';
import { Upload, FileText, CheckCircle, XCircle, Zap, RefreshCw, Briefcase, Layout } from 'lucide-react';
import { Document, Page, pdfjs } from 'react-pdf';
import * as docx from 'docx-preview'; // VITAL for graphical Word Layout generation

// Utilize Vite's native URL resolver to load the local worker safely
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

function App() {
  const [jds, setJds] = useState([]);
  const [selectedJd, setSelectedJd] = useState(null); 
  const [isUploaded, setIsUploaded] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // Format Routing State
  const [fileUrl, setFileUrl] = useState(null);
  const [isDocx, setIsDocx] = useState(false);
  const [resumeText, setResumeText] = useState(''); 
  const [numPages, setNumPages] = useState(null);
  
  // Analysis Results
  const [score, setScore] = useState(0);
  const [matchingSkills, setMatchingSkills] = useState([]);
  const [missingSkills, setMissingSkills] = useState([]);

  // DOM References
  const fileInputRef = useRef(null);
  const docxContainerRef = useRef(null);
  
  const backendUrl = "http://localhost:8081";

  // Fetch Job Descriptions from Backend on Load
  useEffect(() => {
    fetch(`${backendUrl}/api/ats/jds`)
      .then(res => res.json())
      .then(data => {
        setJds(data);
        if (data.length > 0) setSelectedJd(data[0]);
      })
      .catch(err => {
         console.error("Failed to fetch JDs. Is the Spring Boot server running?", err);
      });
  }, []);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const isWordFile = file.name.toLowerCase().endsWith('.docx');
    setIsDocx(isWordFile);

    // Create an object URL directly to the file payload for local browser visual parsing
    const url = URL.createObjectURL(file);
    setFileUrl(url);

    setIsUploaded(true);
    setIsAnalyzing(true);
    setScore(0);
    setResumeText(''); 

    const formData = new FormData();
    formData.append('file', file);
    formData.append('jdId', selectedJd.id);

    try {
      const response = await fetch(`${backendUrl}/api/ats/analyze`, {
        method: 'POST',
        body: formData
      });
      
      const data = await response.json();
      setMatchingSkills(data.matchingSkills || []);
      setMissingSkills(data.missingSkills || []);
      setScore(data.matchPercentage || 0);

      // We still map the raw backend extraction fallback text just in case DOCX visuals fail.
      if (isWordFile) {
         setResumeText(data.extractedText || "No text could be extracted.");
      }

    } catch (error) {
      console.error("Analysis Failed:", error);
      alert("Analysis failed. Make sure your Spring Boot backend is running.");
      setIsUploaded(false);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Graphical Rescore logic for Graphical PDF 
  const handleRescorePdf = async () => {
    const textLayer = document.querySelector('.react-pdf__Page__textContent');
    if (!textLayer) return;

    setIsAnalyzing(true);
    let extractedLiveText = "";
    textLayer.querySelectorAll('span').forEach(span => {
       extractedLiveText += span.innerText + "\n";
    });
    await triggerRescoreApi(extractedLiveText);
  };

  // Graphical Rescore logic for Graphical DOCX (Scraping the DOM Native Layout engine!)
  const handleRescoreDocx = async () => {
    if (!docxContainerRef.current) return;
    
    // We scrape the entire visible graphical Text physically representing the Word Document
    const extractedLiveText = docxContainerRef.current.innerText;
    if (!extractedLiveText || extractedLiveText.trim() === "") return;
    
    setIsAnalyzing(true);
    await triggerRescoreApi(extractedLiveText);
  };

  const triggerRescoreApi = async (textPayload) => {
    try {
      const response = await fetch(`${backendUrl}/api/ats/analyze-text?jdId=${selectedJd.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: textPayload
      });
      
      const data = await response.json();
      setMatchingSkills(data.matchingSkills || []);
      setMissingSkills(data.missingSkills || []);
      setScore(data.matchPercentage || 0);

    } catch (error) {
      console.error("Live Rescore Failed:", error);
    } finally {
      setIsAnalyzing(false);
    }
  }

  const onDocumentLoadSuccess = ({ numPages }) => {
    setNumPages(numPages);
  };

  // MAGIC HOOK 1: React PDF Text Layer Hack
  useEffect(() => {
    if (!fileUrl || isDocx) return;
    const interval = setInterval(() => {
        const textLayer = document.querySelector('.react-pdf__Page__textContent');
        if (textLayer) {
            const spans = textLayer.querySelectorAll('span:not(.editable-pdf-span)');
            if (spans.length > 0) {
                spans.forEach(span => {
                    span.setAttribute('contenteditable', 'true');
                    span.setAttribute('spellcheck', 'false');
                    span.classList.add('editable-pdf-span');
                    span.addEventListener('input', (e) => {
                        e.target.classList.add('edited-span');
                    });
                });
            }
        }
    }, 500); 
    return () => clearInterval(interval);
  }, [fileUrl, isDocx]);


  // MAGIC HOOK 2: Graphical DOCX Preview parsing and Interactive Transformation
  useEffect(() => {
     if (isDocx && fileUrl && docxContainerRef.current) {
        
        // Grab the physical file blob from our local URL mapping
        fetch(fileUrl).then(res => res.blob()).then(blob => {
            
            // Execute the incredibly dense layout translation engine mapping XML to HTML Canvas Nodes
            docx.renderAsync(blob, docxContainerRef.current, null, {
                className: "docx",
                inWrapper: true,
                ignoreWidth: false,
                ignoreHeight: false
            }).then(() => {
                 // Once the Graphical Layout finishes rendering beautifully... Hack it to be editable!
                 const wrapper = docxContainerRef.current.querySelector('.docx-wrapper');
                 if (wrapper) {
                    wrapper.setAttribute('contentEditable', 'true');
                    wrapper.setAttribute('spellcheck', 'false');
                    wrapper.style.outline = 'none';

                    // Attach the familiar iLovePDF visual bounding box CSS hack to all paragraphs graphically
                    wrapper.querySelectorAll('p, span').forEach(el => {
                        el.classList.add('editable-pdf-span');
                    });
                 }
            });
        });
     }
  }, [isDocx, fileUrl]);


  const triggerFileSelect = () => {
    if (fileInputRef.current) fileInputRef.current.click();
  }


  const renderVisualEditor = () => {
    if (!isUploaded) {
      return (
        <div className="upload-dropzone" onClick={triggerFileSelect}>
          <Upload size={48} className="gradient-text" />
          <div>
            <h3>Upload your Resume (.pdf or .docx)</h3>
            <p>Drag and drop or click to browse files</p>
          </div>
          <input 
            type="file" 
            accept=".pdf,.docx" 
            style={{ display: 'none' }} 
            ref={fileInputRef}
            onChange={handleFileUpload}
          />
        </div>
      );
    }

    if (isDocx) {
        return (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#334155', borderRadius: '8px', overflow: 'hidden' }}>
            <div style={{ padding: '0.8rem 1.5rem', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>

  {/* TOP BAR */}
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
    <div>
      <h3 style={{ margin: 0, color: '#0f172a', fontSize: '1rem' }}>
        Graphical WYSIWYG Editor (Microsoft DOCX)
      </h3>
    </div>

    <button onClick={handleRescoreDocx} className="btn btn-primary">
      {isAnalyzing ? "Evaluating..." : "Save & Rescore"}
    </button>
  </div>

  {/* 🔥 WORD TOOLBAR */}
  <div style={{ display: 'flex', gap: '10px', marginTop: '10px', flexWrap: 'wrap' }}>
    
    <button onClick={() => document.execCommand('bold')}><b>B</b></button>
    <button onClick={() => document.execCommand('italic')}><i>I</i></button>
    <button onClick={() => document.execCommand('underline')}><u>U</u></button>

    <button onClick={() => document.execCommand('insertUnorderedList')}>• List</button>
    <button onClick={() => document.execCommand('insertOrderedList')}>1. List</button>

    <button onClick={() => document.execCommand('justifyLeft')}>Left</button>
    <button onClick={() => document.execCommand('justifyCenter')}>Center</button>
    <button onClick={() => document.execCommand('justifyRight')}>Right</button>

    {/* FONT SIZE */}
    <select onChange={(e) => document.execCommand('fontSize', false, e.target.value)}>
      <option value="3">Normal</option>
      <option value="4">Medium</option>
      <option value="5">Large</option>
      <option value="6">XL</option>
    </select>

    {/* FONT FAMILY */}
    <select onChange={(e) => document.execCommand('fontName', false, e.target.value)}>
      <option value="Arial">Arial</option>
      <option value="Times New Roman">Times New Roman</option>
      <option value="Calibri">Calibri</option>
      <option value="Verdana">Verdana</option>
    </select>

  </div>
</div>
            
            <div className="pdf-viewer-scroll-container" style={{ flex: 1, overflowY: 'auto', display: 'flex', justifyContent: 'center', padding: '2rem 0' }}>
               <div 
                  ref={docxContainerRef} 
                  className="pdf-page-shadow" 
                  style={{ background: 'white', minHeight: '1000px', width: '800px', maxWidth: '100%', borderRadius: '4px' }}
               >
                  {/* The Document XML graphical engine renders entirely inside here */}
               </div>
            </div>
          </div>
        );
    }

    // PDF RENDER ROUTE
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#334155', borderRadius: '8px', overflow: 'hidden' }}>
        {handleRescorePdf}
        
        <div className="pdf-viewer-scroll-container" style={{ flex: 1, overflowY: 'auto', display: 'flex', justifyContent: 'center', padding: '2rem 0' }}>
            <Document 
               file={fileUrl} 
               onLoadSuccess={onDocumentLoadSuccess}
               loading={<div style={{color:'white', padding: '2rem'}}>Drawing PDF Vector Layout...</div>}
            >
              <Page 
                 pageNumber={1} 
                 renderTextLayer={true} 
                 renderAnnotationLayer={false}
                 scale={1.3} 
                 className="pdf-page-shadow"
              />
            </Document>
        </div>
      </div>
    );
  };

  return (
    <div className="app-container">
      {/* Navbar */}
      <nav className="navbar">
        <div className="navbar-brand">
          <Briefcase className="gradient-text" />
          <span><strong className="gradient-text">ATS</strong> Mastery</span>
        </div>
      </nav>

      {/* Main Content */}
      <main className="main-content">
        {/* Editor Panel */}
        <section className="panel editor-panel" style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="panel-header">
            <h2 className="panel-title">
              <FileText size={20} className="gradient-text" />
              Live Resume Layout
            </h2>
            {isUploaded && (
               <button className="btn btn-ghost" onClick={() => {
                   setIsUploaded(false); 
                   setScore(0);
                   setFileUrl(null);
                   setIsDocx(false);
                   setResumeText('');
                   if(fileInputRef.current) fileInputRef.current.value='';
                }}>Upload New Layout</button>
            )}
          </div>
          
          {renderVisualEditor()}
        </section>

        {/* Analysis Panel */}
        <section className="panel analysis-panel">
          <div className="panel-header">
            <h2 className="panel-title">
              <Zap size={20} className="gradient-text" />
              ATS Evaluation
            </h2>
          </div>

          <div className="input-group">
            <label className="input-label">Select Target Job Role</label>
            <select 
              className="form-control" 
              value={selectedJd ? selectedJd.id : ''} 
              onChange={(e) => setSelectedJd(jds.find(jd => jd.id === parseInt(e.target.value)))}
              disabled={jds.length === 0}
            >
              {jds.length === 0 && <option>Connecting to Backend JDs...</option>}
              {jds.map(jd => (
                <option key={jd.id} value={jd.id}>{jd.title}</option>
              ))}
            </select>
          </div>

          <div className="score-container">
            <div className="score-circle" style={{ '--score': `${score}%`, '--success': score >= 80 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444' }}>
              <div className={isAnalyzing ? "score-value" : "score-value score-animate"}>
                {score} <span className="score-unit">/ 100</span>
              </div>
            </div>
            <div className="score-label">Intelligent Match Score</div>
          </div>

          {isUploaded && (
            <>
              <div className="skills-section">
                <h3 className="skills-header" style={{ color: 'var(--danger)' }}>
                  <XCircle size={16} /> 
                  Missing Skills ({missingSkills.length})
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                  Inject these into your resume horizontally on the left.
                </p>
                <div className="skills-list">
                  {missingSkills.map(skill => (
                    <div key={skill} className="skill-chip missing" style={{ cursor: 'copy' }}>
                      {skill}
                    </div>
                  ))}
                  {missingSkills.length === 0 && (
                    <div style={{ color: 'var(--success)', fontSize: '0.875rem' }}>All required skills are present! 🎉</div>
                  )}
                </div>
              </div>

              <div className="skills-section">
                <h3 className="skills-header" style={{ color: 'var(--success)' }}>
                  <CheckCircle size={16} /> 
                  Matching Skills ({matchingSkills.length})
                </h3>
                <div className="skills-list">
                  {matchingSkills.map(skill => (
                    <div key={skill} className="skill-chip match">
                      {skill}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
