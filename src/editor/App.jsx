import React, { useEffect, useState } from 'react';
import { EditorProvider, useEditor } from './core/EditorContext';
import ErrorBoundary from './components/ErrorBoundary';
import Shell from './components/Shell';
import { ToastProvider } from './ui/Toast';

function EditorLoader() {
    const { dispatch, keyframeManager, bus } = useEditor();
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        const animationId = parseInt(window.oloLottie?.animationId, 10) || 0;
        if (animationId <= 0 || loaded) return;

        const load = async () => {
            try {
                const res = await fetch(
                    `${window.oloLottie.restUrl}animations/${animationId}`,
                    { headers: { 'X-WP-Nonce': window.oloLottie.nonce } }
                );
                if (!res.ok) return;
                const data = await res.json();
                dispatch({
                    type: 'LOAD_STATE',
                    payload: {
                        title: data.title || 'Untitled Animation',
                        canvasWidth: data.width || 800,
                        canvasHeight: data.height || 600,
                        fps: data.fps || 30,
                        duration: data.duration || 3,
                    },
                });
                if (data.editor_state?.keyframes) {
                    keyframeManager.fromJSON(data.editor_state.keyframes);
                }
                if (data.editor_state?.layers) {
                    // Wait a tick to allow Fabric init
                    setTimeout(() => bus.emit('load-layers', data.editor_state.layers), 150);
                }
                setLoaded(true);
            } catch (e) {
                console.error('Failed to load animation:', e);
            }
        };

        const timeout = setTimeout(load, 200);
        return () => clearTimeout(timeout);
    }, [loaded, bus, dispatch, keyframeManager]);

    return null;
}

export default function App() {
    return (
        <ErrorBoundary>
            <EditorProvider>
                <ToastProvider>
                    <EditorLoader />
                    <Shell />
                </ToastProvider>
            </EditorProvider>
        </ErrorBoundary>
    );
}
