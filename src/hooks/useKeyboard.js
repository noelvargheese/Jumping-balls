import { useState, useEffect } from 'react';

export const useKeyboard = () => {
    const [actions, setActions] = useState({
        forward: false,
        backward: false,
        left: false,
        right: false,
        boost: false,
        brake: false,
        up: false,
        down: false,
    });

    useEffect(() => {
        const handleKeyDown = (e) => {
            switch (e.code) {
                case 'ArrowUp':
                case 'KeyW':
                    setActions((prev) => ({ ...prev, forward: true }));
                    break;
                case 'ArrowDown':
                case 'KeyS':
                    setActions((prev) => ({ ...prev, backward: true }));
                    break;
                case 'ArrowLeft':
                case 'KeyA':
                    setActions((prev) => ({ ...prev, left: true }));
                    break;
                case 'ArrowRight':
                case 'KeyD':
                    setActions((prev) => ({ ...prev, right: true }));
                    break;
                case 'Space':
                    setActions((prev) => ({ ...prev, up: true }));
                    break;
                case 'ShiftLeft':
                    setActions((prev) => ({ ...prev, boost: true }));
                    break;
                case 'ControlLeft':
                case 'KeyC':
                    setActions((prev) => ({ ...prev, down: true }));
                    break;
            }
        };

        const handleKeyUp = (e) => {
            switch (e.code) {
                case 'ArrowUp':
                case 'KeyW':
                    setActions((prev) => ({ ...prev, forward: false }));
                    break;
                case 'ArrowDown':
                case 'KeyS':
                    setActions((prev) => ({ ...prev, backward: false }));
                    break;
                case 'ArrowLeft':
                case 'KeyA':
                    setActions((prev) => ({ ...prev, left: false }));
                    break;
                case 'ArrowRight':
                case 'KeyD':
                    setActions((prev) => ({ ...prev, right: false }));
                    break;
                case 'Space':
                    setActions((prev) => ({ ...prev, up: false }));
                    break;
                case 'ShiftLeft':
                    setActions((prev) => ({ ...prev, boost: false }));
                    break;
                case 'ControlLeft':
                case 'KeyC':
                    setActions((prev) => ({ ...prev, down: false }));
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, []);

    return actions;
};
