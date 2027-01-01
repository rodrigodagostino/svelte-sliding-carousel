import { chromium, devices } from 'playwright';
import { build } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

const counts = [10, 50, 100, 500];
const transitions = ['slide', 'fade', 'cards', 'coverflow'];
const motions = ['drag', 'snap', 'scroll'];
const filter = process.argv[2];
if (filter && ![...counts.map(String), ...transitions, ...motions].includes(filter))
	throw Error(`Unknown benchmark filter: ${filter}`);

const [bundle] = await build({
	configFile: false,
	logLevel: 'error',
	plugins: [svelte({ configFile: false })],
	build: {
		write: false,
		lib: { entry: 'benchmarks/carousel.js', name: 'benchmark', formats: ['iife'] },
	},
});

async function measure(page, scenario) {
	await page.goto('about:blank');
	await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1">');
	for (const file of bundle.output) {
		if (file.type === 'chunk') await page.addScriptTag({ content: file.code });
		else if (file.fileName.endsWith('.css')) await page.addStyleTag({ content: file.source });
	}
	await page.evaluate((scenario) => {
		window.api = window.benchmark.setup(scenario);
	}, scenario);
	await page.waitForFunction(
		(count) => window.api.root.isReady && window.api.slides.count === count,
		scenario.count
	);
	const { x, y, width, height } = await page.locator('.ssc-track').boundingBox();
	if (scenario.motion === 'drag') {
		await page.mouse.move(x + width * 0.9, y + height / 2);
		await page.mouse.down();
		await page.mouse.move(x + width * 0.8, y + height / 2);
	}
	await page.evaluate(async () => {
		for (let i = 0; i < 10; i++) await new Promise(requestAnimationFrame);
	});

	const session = await page.context().newCDPSession(page);
	await session.send('Performance.enable');
	async function metrics() {
		const { metrics } = await session.send('Performance.getMetrics');
		return Object.fromEntries(metrics.map(({ name, value }) => [name, value]));
	}

	const before = await metrics();
	const start = await page.evaluate((motion) => {
		const { track, navigation } = window.api;
		const position = track.position;
		window.times = [];
		requestAnimationFrame(function tick(time) {
			window.times.push(time);
			window.frame = requestAnimationFrame(tick);
		});
		if (motion === 'snap') navigation.goTo(4, { duration: 750, easing: 'linear' });
		return position;
	}, scenario.motion);
	if (scenario.motion === 'drag') {
		await page.mouse.move(x + width * 0.1, y + height / 2, { steps: 45 });
	} else if (scenario.motion === 'snap') {
		await page.waitForFunction(() => window.api.motion.state === 'idle');
	} else {
		await page.waitForFunction(() => window.times.length >= 45);
	}
	const after = await metrics();
	const { times, position } = await page.evaluate(() => {
		cancelAnimationFrame(window.frame);
		return { times: window.times, position: window.api.track.position };
	});
	if (scenario.motion === 'drag') await page.mouse.up();
	await session.detach();
	if (start === position || times.length < 2) throw Error('No motion recorded');
	const average = (key) => (((after[key] - before[key]) * 1000) / times.length).toFixed(3);
	const missed = times
		.slice(1)
		.reduce(
			(sum, time, i) => sum + Math.max(0, Math.round(((time - times[i]) * 60) / 1000) - 1),
			0
		);
	console.log(
		[
			scenario.device,
			scenario.count,
			scenario.transition,
			scenario.motion,
			times.length,
			missed,
			...['ScriptDuration', 'RecalcStyleDuration', 'LayoutDuration', 'TaskDuration'].map(average),
		].join(',')
	);
}

const browser = await chromium.launch();
try {
	console.log(
		'device,slides,transition,motion,frames,estimatedMissedFrames,scriptMs,styleMs,layoutMs,taskMs'
	);
	for (const device of ['Desktop Chrome', 'Pixel 5']) {
		const page = await browser.newPage(devices[device]);
		for (const count of counts) {
			for (const transition of transitions) {
				for (const motion of motions) {
					if (filter && ![String(count), transition, motion].includes(filter)) continue;
					await measure(page, { device, count, transition, motion });
				}
			}
		}
		await page.close();
	}
} finally {
	await browser.close();
}
