"use client";
/**
 * Real-asset viewers for rooms. They are only offered when the hotel has
 * uploaded a genuine 360° panorama (equirectangular photo) or a real 3D model
 * (.glb) — ordinary photos are never presented as 3D.
 */
import { Canvas, useLoader } from "@react-three/fiber";
import { Bounds, Center, Environment, Lightformer, OrbitControls, useGLTF } from "@react-three/drei";
import { Suspense } from "react";
import * as THREE from "three";

function PanoramaSphere({ url }: { url: string }) {
  const tex = useLoader(THREE.TextureLoader, url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return (
    <mesh scale={[-1, 1, 1]}>
      <sphereGeometry args={[50, 64, 40]} />
      <meshBasicMaterial map={tex} side={THREE.BackSide} toneMapped={false} />
    </mesh>
  );
}

export function PanoramaViewer({ url, reducedMotion }: { url: string; reducedMotion?: boolean }) {
  return (
    <Canvas camera={{ fov: 70, position: [0, 0, 0.1] }} dpr={[1, 1.75]}>
      <Suspense fallback={null}>
        <PanoramaSphere url={url} />
      </Suspense>
      <OrbitControls enableZoom={false} enablePan={false} rotateSpeed={-0.35} autoRotate={!reducedMotion} autoRotateSpeed={0.3} enableDamping />
    </Canvas>
  );
}

function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene} />;
}

export function ModelViewer({ url, reducedMotion }: { url: string; reducedMotion?: boolean }) {
  return (
    <Canvas camera={{ fov: 40, position: [4, 3, 6] }} dpr={[1, 1.75]}>
      <color attach="background" args={["#0b2923"]} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 8, 4]} intensity={1.2} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2} position={[0, 5, -5]} scale={[10, 5, 1]} />
        <Lightformer form="rect" intensity={1} position={[-5, 2, 5]} scale={[10, 5, 1]} />
      </Environment>
      <Suspense fallback={null}>
        <Bounds fit clip observe margin={1.15}>
          <Center>
            <Model url={url} />
          </Center>
        </Bounds>
      </Suspense>
      <OrbitControls makeDefault enablePan={false} autoRotate={!reducedMotion} autoRotateSpeed={0.4} enableDamping minPolarAngle={0.2} maxPolarAngle={Math.PI / 2.05} />
    </Canvas>
  );
}
