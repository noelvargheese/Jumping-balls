import { useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useSphere } from '@react-three/cannon';
import { Vector3 } from 'three';
import { useKeyboard } from '../hooks/useKeyboard';

export const Player = () => {
    const { forward, backward, left, right, boost, up, down } = useKeyboard();
    const { camera } = useThree();

    // Game State
    const [snakeLength, setSnakeLength] = useState(1);

    // Trail History for Body Segments
    const history = useRef([]);
    const historyLimit = 2000; // Increased to support long snakes

    // Body Ref Array to prevent render access
    const bodyRefs = useRef([]);

    // Jump Fuel Timer
    const jumpTimer = useRef(0);

    // HEAD Physics
    const [ref, api] = useSphere(() => ({
        mass: 50,
        position: [0, 5, 0],
        args: [1],
        linearDamping: 0.5,
        angularDamping: 0.5,
        name: 'player-head',
        onCollide: () => {
            // Reset jump fuel on collision with anything (ground/platforms)
            // We could filter here if needed, but "any solid" is good.
            // Note: Apples are sensors, usually don't trigger recoil but might trigger event.
            // If we jump off an apple, that's a feature.
            jumpTimer.current = 0;
        }
    }));

    useFrame(() => {
        if (!ref.current) return;

        // --- Controls (Existing Flight Logic) ---
        const speed = boost ? 120 : 60;
        const lift = 80;

        if (forward) api.applyImpulse([0, 0, -speed * 0.1], [0, 0, 0]);
        if (backward) api.applyImpulse([0, 0, speed * 0.1], [0, 0, 0]);
        if (left) api.applyImpulse([-speed * 0.1, 0, 0], [0, 0, 0]);
        if (right) api.applyImpulse([speed * 0.1, 0, 0], [0, 0, 0]);

        // Jump / Launch (Limited Fuel)
        if (up && jumpTimer.current < 60) {
            api.applyImpulse([0, 150 * 0.1, 0], [0, 0, 0]);
            jumpTimer.current++;
        }

        if (down) api.applyImpulse([0, -lift * 0.1, 0], [0, 0, 0]);

        // --- Camera Follow ---
        const playerPos = new Vector3();
        ref.current.getWorldPosition(playerPos);
        const offset = new Vector3(0, 15, 25);
        camera.position.lerp(playerPos.clone().add(offset), 0.1);
        camera.lookAt(playerPos);

        // --- Snake Body History (Movement Based) ---
        const minMoveDist = 0.5;
        const lastPos = history.current.length > 0 ? history.current[0].pos : null;

        if (!lastPos || playerPos.distanceTo(lastPos) > minMoveDist) {
            history.current.unshift({
                pos: playerPos.clone(),
                rot: ref.current.rotation.clone()
            });

            // Trim history
            if (history.current.length > historyLimit) {
                history.current.pop();
            }
        }

        // --- Update Body Visuals without triggering render ---
        // spacing * i = index in history
        const spacing = 5; // 5 * 0.5 = 2.5 units apart
        for (let i = 1; i < snakeLength; i++) {
            const index = i * spacing;
            const point = history.current[index];
            const mesh = bodyRefs.current[i];

            if (point && mesh) {
                mesh.position.copy(point.pos);
                // Also copy rotation if desired: mesh.quaternion.copy(point.rot)
                // For simplicity, we just ensure it's positioned out of the way if no point yet
                mesh.visible = true;
            } else if (mesh) {
                // If history hasn't caught up, hide the mesh temporarily
                mesh.visible = false;
            }
        }

        // --- Self-Collision Check (Death) ---
        // Only check if we actually have a body
        if (snakeLength > 2) {
            const headPos = ref.current.position;
            const spacing = 5; // Updated to match render spacing
            const minSafeIndex = 15; // Ignore immediate neck segments

            for (let i = 0; i < snakeLength; i++) {
                const index = i * spacing;
                if (index < minSafeIndex) continue; // Skip neck

                const segment = history.current[index];
                if (segment) {
                    const dx = headPos.x - segment.pos.x;
                    const dy = headPos.y - segment.pos.y;
                    const dz = headPos.z - segment.pos.z;
                    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

                    if (dist < 1.5) {
                        // COLLISION!
                        setSnakeLength(1);
                        history.current = []; // Clear trail
                        console.log("DIED! Resetting.");
                        break;
                    }
                }
            }
        }
    });

    return (
        <group>
            {/* HEAD */}
            <mesh ref={ref} castShadow>
                <boxGeometry args={[2, 2, 2]} />
                <meshNormalMaterial />
            </mesh>

            {/* BODY SEGMENTS */}
            {Array.from({ length: snakeLength }).map((_, i) => {
                if (i === 0) return null; // Head is already rendered above

                return (
                    <mesh
                        key={i}
                        ref={el => bodyRefs.current[i] = el}
                        castShadow
                    >
                        <boxGeometry args={[1.8, 1.8, 1.8]} />
                        <meshNormalMaterial />
                    </mesh>
                );
            })}
        </group>
    );
};
