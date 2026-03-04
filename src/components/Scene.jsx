import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/cannon';
import { Environment, OrbitControls, Stars } from '@react-three/drei';

export const Scene = ({ children }) => {
    return (
        <Canvas
            shadows
            camera={{ position: [20, 20, 20], fov: 45 }}
            style={{ background: '#2a2a2a', width: '100vw', height: '100vh' }}
        >
            <fog attach="fog" args={['#2a2a2a', 10, 60]} />

            {/* Industrial Lighting - Brighter */}
            <ambientLight intensity={0.6} />
            <directionalLight
                position={[10, 20, 10]}
                intensity={2.0}
                castShadow
                shadow-mapSize={[2048, 2048]}
            />
            <pointLight position={[-10, 5, -10]} intensity={1.0} color="#00ffff" />
            <pointLight position={[10, 5, 10]} intensity={1.0} color="#ff00ff" />

            {/* Physics World */}
            <Physics gravity={[0, -9.81, 0]}>
                {children}
            </Physics>

            {/* Environment / Background */}
            <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
            <Environment preset="city" />

            {/* Dev Controls - Remove for Isometric Lock later if strict */}
            {/* <OrbitControls /> */}
        </Canvas>
    );
};
