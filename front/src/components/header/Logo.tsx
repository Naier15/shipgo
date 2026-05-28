"use client";

import { useEffect, useRef } from "react";
import { Application, Assets } from "pixi.js";
import { PixiFactory } from "pixi-dragonbones-runtime";

function safeDestroyApp(app: Application) {
  try {
    app.canvas?.remove();
    app.destroy(true, { children: true });
  } catch {}
}

const Logo = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let intervalId: ReturnType<typeof setInterval> | null = null;
    let appRef: Application | null = null;

    const WIDTH = 50;
    const HEIGHT = 30;
    const resolution = Math.min(
      typeof window !== "undefined" ? window.devicePixelRatio : 1,
      3
    );

    (async () => {
      const application = new Application();
      try {
        await application.init({
          width: WIDTH,
          height: HEIGHT,
          background: 0x000000,
          backgroundAlpha: 0,
          antialias: true,
          resolution,
          autoDensity: true,
        });
      } catch {
        return;
      }

      if (cancelled) {
        safeDestroyApp(application);
        return;
      }

      appRef = application;
      const canvas = application.canvas;
      containerRef.current?.appendChild(canvas);

      const [skeData, texData, texPng] = await Promise.all([
        Assets.load("/logo/ShipGo_ske.json"),
        Assets.load("/logo/ShipGo_tex.json"),
        Assets.load("/logo/ShipGo_tex.png"),
      ]);

      if (cancelled) {
        safeDestroyApp(application);
        appRef = null;
        return;
      }

      const factory = PixiFactory.factory;
      factory.parseDragonBonesData(skeData);
      factory.parseTextureAtlasData(texData, texPng);

      const armatureDisplay = factory.buildArmatureDisplay("Armature");
      if (!armatureDisplay) return;

      const armatureData = armatureDisplay.armature.armatureData;
      const origWidth = armatureData.aabb.width;
      const origHeight = armatureData.aabb.height;
      const scale = Math.min(WIDTH / origWidth, HEIGHT / origHeight);
      armatureDisplay.scale.set(scale);

      armatureDisplay.position.set(0, 0);
      application.stage.addChild(armatureDisplay);

      // Выравниваем по фактическим границам отрисовки: центр по X, низ графики — на нижней кромке канваса.
      const b = armatureDisplay.getBounds();
      const dx = WIDTH / 2 - (b.minX + b.maxX) / 2;
      const dy = HEIGHT - b.maxY;
      armatureDisplay.position.set(dx, dy);

      intervalId = setInterval(() => {
        armatureDisplay.animation.play("animtion0", 1);
      }, 8000);
    })();

    return () => {
      cancelled = true;
      if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
      }
      if (appRef) {
        safeDestroyApp(appRef);
        appRef = null;
      }
    };
  }, []);

  return <div ref={containerRef} />;
};

export default Logo;
