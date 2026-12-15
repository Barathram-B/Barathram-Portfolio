import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Icosahedron, Stars } from "@react-three/drei";

function Core() {
  const group = useRef();
  const inner = useRef();

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const { pointer } = state;
    if (group.current) {
      group.current.rotation.y = t * 0.18 + pointer.x * 0.4;
      group.current.rotation.x = pointer.y * 0.25;
    }
    if (inner.current) {
      inner.current.rotation.y = -t * 0.3;
      inner.current.rotation.z = t * 0.12;
    }
  });

  return (
    <group ref={group}>
      <Icosahedron args={[1.6, 1]}>
        <meshBasicMaterial color="#8b5cf6" wireframe transparent opacity={0.55} />
      </Icosahedron>
      <Icosahedron ref={inner} args={[1.05, 0]}>
        <meshBasicMaterial color="#d946ef" wireframe transparent opacity={0.8} />
      </Icosahedron>
      <Icosahedron args={[0.55, 0]}>
        <meshBasicMaterial color="#22d3ee" wireframe transparent opacity={0.9} />
      </Icosahedron>
    </group>
  );
}

export default function TechOrb() {
  return (
    <Canvas
      camera={{ position: [0, 0, 5], fov: 45 }}
      dpr={[1, 1.5]}
      gl={{ alpha: true, antialias: true }}
      style={{ position: "absolute", inset: 0 }}
    >
      <ambientLight intensity={0.6} />
      <Stars radius={30} depth={20} count={800} factor={2} saturation={0} fade speed={0.6} />
      <Core />
    </Canvas>
  );
}
