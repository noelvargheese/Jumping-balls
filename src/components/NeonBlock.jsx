import { useBox } from '@react-three/cannon';
import { Edges } from '@react-three/drei';

export const NeonBlock = ({ position, args = [1, 1, 1], color = "black", edgeColor = "#39ff14" }) => {
    const [ref] = useBox(() => ({ type: 'Static', position, args }));

    return (
        <mesh ref={ref} castShadow receiveShadow>
            <boxGeometry args={args} />
            <meshStandardMaterial color={color} roughness={0.1} metalness={0.8} />
            <Edges
                scale={1.0}
                threshold={15} // Display edges only when angle between faces exceeds this value
                color={edgeColor}
            />
        </mesh>
    );
};
