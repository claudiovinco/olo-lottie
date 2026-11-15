import React, { useState, useMemo } from 'react';
import { useEditor } from '../core/EditorContext';
import Modal from '../ui/Modal';
import IconButton from '../ui/IconButton';
import Icon from '../ui/Icon';
import { useToast } from '../ui/Toast';

export default function ExportModal({ open, onClose }) {
    const { state, generateLottie } = useEditor();
    const [tab, setTab] = useState('json');
    const toast = useToast();

    const filename = (state.title || 'animation').replace(/[^\w\s-]/g, '').replace(/\s+/g, '_').toLowerCase();
    const lottieJson = useMemo(() => open ? generateLottie() : null, [open, generateLottie]);

    const downloadJson = () => {
        const blob = new Blob([JSON.stringify(lottieJson, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `${filename}.json`; a.click();
        URL.revokeObjectURL(url);
        toast.success('Lottie JSON scaricato');
    };

    const copyEmbedHtml = () => {
        const id = parseInt(window.oloLottie?.animationId, 10) || 0;
        if (id <= 0) { toast.warning('Salva prima l’animazione'); return; }
        const url = `${window.oloLottie.restUrl}public/animations/${id}`;
        const code = `<script src="https://cdn.jsdelivr.net/npm/lottie-web@5.12.2/build/player/lottie.min.js"></script>
<div id="olo-lottie-${id}" style="width:${state.canvasWidth}px;height:${state.canvasHeight}px;"></div>
<script>
  fetch("${url}").then(r=>r.json()).then(d=>lottie.loadAnimation({
    container: document.getElementById("olo-lottie-${id}"),
    renderer: "svg", loop: true, autoplay: true,
    animationData: d.lottie_json
  }));
<\/script>`;
        navigator.clipboard.writeText(code);
        toast.success('Codice HTML copiato');
    };

    const copyEmbedReact = () => {
        const id = parseInt(window.oloLottie?.animationId, 10) || 0;
        if (id <= 0) { toast.warning('Salva prima l’animazione'); return; }
        const url = `${window.oloLottie.restUrl}public/animations/${id}`;
        const code = `import { useEffect, useRef } from 'react';
import lottie from 'lottie-web';

export default function OloLottieAnim() {
  const ref = useRef(null);
  useEffect(() => {
    fetch("${url}").then(r => r.json()).then(data => {
      lottie.loadAnimation({
        container: ref.current,
        renderer: 'svg', loop: true, autoplay: true,
        animationData: data.lottie_json,
      });
    });
  }, []);
  return <div ref={ref} style={{ width: ${state.canvasWidth}, height: ${state.canvasHeight} }} />;
}`;
        navigator.clipboard.writeText(code);
        toast.success('Codice React copiato');
    };

    const copyShortcode = () => {
        const id = parseInt(window.oloLottie?.animationId, 10) || 0;
        if (id <= 0) { toast.warning('Salva prima l’animazione'); return; }
        navigator.clipboard.writeText(`[olo_lottie id="${id}"]`);
        toast.success('Shortcode copiato');
    };

    const embedHtml = window.oloLottie?.animationId ? `<!-- Lottie player via REST -->
<div id="olo-lottie-X" style="width:${state.canvasWidth}px;height:${state.canvasHeight}px;"></div>` : '';

    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Esporta animazione"
            size="lg"
            footer={
                <>
                    <IconButton variant="ghost" onClick={onClose}>Chiudi</IconButton>
                </>
            }
        >
            <div className="olo-export__tabs">
                <button className={`olo-export__tab ${tab === 'json' ? 'olo-export__tab--active' : ''}`} onClick={() => setTab('json')}>Lottie JSON</button>
                <button className={`olo-export__tab ${tab === 'html' ? 'olo-export__tab--active' : ''}`} onClick={() => setTab('html')}>HTML embed</button>
                <button className={`olo-export__tab ${tab === 'react' ? 'olo-export__tab--active' : ''}`} onClick={() => setTab('react')}>React</button>
                <button className={`olo-export__tab ${tab === 'wp' ? 'olo-export__tab--active' : ''}`} onClick={() => setTab('wp')}>WordPress</button>
            </div>

            {tab === 'json' && (
                <div>
                    <p style={{ marginBottom: 12, color: 'var(--olo-text-2)' }}>
                        Lottie JSON ufficiale — caricabile in qualsiasi player Lottie (lottie-web, dotLottie, Rive, ecc).
                    </p>
                    <div className="olo-export__row">
                        <IconButton icon="download" onClick={downloadJson} variant="primary">Scarica {filename}.json</IconButton>
                    </div>
                    <pre className="olo-export__code">{JSON.stringify(lottieJson, null, 2)}</pre>
                </div>
            )}

            {tab === 'html' && (
                <div>
                    <p style={{ marginBottom: 12, color: 'var(--olo-text-2)' }}>
                        Codice HTML da incollare in qualsiasi pagina. Carica l'animazione tramite REST API pubblica.
                    </p>
                    <div className="olo-export__row">
                        <IconButton icon="copy" onClick={copyEmbedHtml} variant="primary">Copia codice</IconButton>
                    </div>
                    <pre className="olo-export__code">{embedHtml || '— Salva prima l’animazione —'}</pre>
                </div>
            )}

            {tab === 'react' && (
                <div>
                    <p style={{ marginBottom: 12, color: 'var(--olo-text-2)' }}>
                        Componente React pronto. Usa lottie-web (installato come dipendenza).
                    </p>
                    <div className="olo-export__row">
                        <IconButton icon="copy" onClick={copyEmbedReact} variant="primary">Copia componente</IconButton>
                    </div>
                </div>
            )}

            {tab === 'wp' && (
                <div>
                    <p style={{ marginBottom: 12, color: 'var(--olo-text-2)' }}>
                        Usa lo shortcode WordPress per inserire l'animazione in qualsiasi post / pagina.
                    </p>
                    <div className="olo-export__row">
                        <IconButton icon="copy" onClick={copyShortcode} variant="primary">Copia shortcode</IconButton>
                    </div>
                    <pre className="olo-export__code">{`[olo_lottie id="${window.oloLottie?.animationId || 'X'}"]`}</pre>
                </div>
            )}
        </Modal>
    );
}
