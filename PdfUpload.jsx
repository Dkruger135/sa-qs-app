export default function PdfUpload({ planFile, onFileSelect }) {
  return (
    <section>
      <h2>PDF Floor Plan Upload</h2>
      <p className="estimate-disclaimer">
        Prototype mode: plan analysis is disabled until a secure server-side
        reader is configured. The selected file remains in this browser session
        and is not sent to an AI service.
      </p>
      <input
        type="file"
        accept="application/pdf,.pdf"
        aria-label="Choose a PDF floor plan"
        onChange={(event) => onFileSelect(event.target.files?.[0] || null)}
      />
      {planFile && (
        <p role="status" aria-live="polite">
          Selected: {planFile.name}
        </p>
      )}
    </section>
  );
}
