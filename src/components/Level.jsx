import { usePlane } from '@react-three/cannon';
import { NeonBlock } from './NeonBlock';

export const Level = () => {
    // Floor (Safety Net / Void)
    const [ref] = usePlane(() => ({
        rotation: [-Math.PI / 2, 0, 0],
        position: [0, -5, 0], // Lower than start
        material: { friction: 0.1, restitution: 0.5 }
    }));

    // Generate Parkour Spiral
    const platforms = [];
    const count = 30;
    for (let i = 0; i < count; i++) {
        const angle = i * 0.8;
        const radius = 12 + (i * 0.2); // Slowly widening spiral
        const height = i * 2.5; // Step height
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;

        platforms.push(
            <NeonBlock
                key={i}
                position={[x, height, z]}
                args={[5, 0.5, 5]}
                edgeColor="#39ff14" // Lime Neon
            />
        );

        // Random Obstacles (White Neon) on some platforms
        if (i % 3 === 0 && i > 0) {
            platforms.push(
                <NeonBlock
                    key={`obs-${i}`}
                    position={[x, height + 1.5, z]}
                    args={[1, 2, 1]}
                    color="#000"
                    edgeColor="#ffffff" // White Neon
                />
            );
        }
    }

    return (
        <group>
            {/* Floor Visuals - Dark Grid */}
            <mesh ref={ref} receiveShadow>
                <planeGeometry args={[200, 200]} />
                <meshStandardMaterial color="#050505" roughness={0.1} metalness={0.9} />
            </mesh>

            {/* Parkour Track */}
            {platforms}

            {/* Starting Platform */}
            <NeonBlock position={[0, 0, 0]} args={[10, 1, 10]} edgeColor="#00ffff" />
        </group>
    );
};
