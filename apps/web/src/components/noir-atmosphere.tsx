"use client";

import { useEffect, useRef } from "react";

function RainDrops() {
	const containerRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const prefersReduced = window.matchMedia(
			"(prefers-reduced-motion: reduce)",
		).matches;
		if (prefersReduced || !containerRef.current) return;

		const container = containerRef.current;
		const count = 50;
		for (let i = 0; i < count; i++) {
			const drop = document.createElement("div");
			drop.style.position = "absolute";
			drop.style.width = "1px";
			drop.style.background =
				"linear-gradient(to bottom, transparent, rgba(255,140,0,0.08), transparent)";
			drop.style.left = `${Math.random() * 100}%`;
			drop.style.height = `${Math.random() * 60 + 20}px`;
			drop.style.animationName = "rain-fall";
			drop.style.animationTimingFunction = "linear";
			drop.style.animationIterationCount = "infinite";
			drop.style.animationDuration = `${Math.random() * 1.5 + 0.8}s`;
			drop.style.animationDelay = `${Math.random() * 2}s`;
			drop.style.opacity = `${Math.random() * 0.4 + 0.1}`;
			container.appendChild(drop);
		}

		return () => {
			container.innerHTML = "";
		};
	}, []);

	return <div ref={containerRef} className="noir-rain-container" aria-hidden="true" />;
}

export function NoirAtmosphere() {
	return (
		<>
			<div className="noir-grain" aria-hidden="true" />
			<div className="noir-vignette" aria-hidden="true" />
			<RainDrops />
			<div className="noir-watermark" aria-hidden="true">
				RESTRICTED ACCESS
			</div>
		</>
	);
}
