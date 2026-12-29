/**
 * Like setInterval, but it keeps its pace when the host looks at another tab.
 * Browsers slow down the timers of hidden pages, but not those of a worker.
 * Returns a function which stops it.
 */
export function steadyTimer (callback, ms)
{
    const code = `setInterval(() => postMessage(0), ${Number(ms)});`;
    const url = URL.createObjectURL(new Blob([ code ], { type: 'text/javascript' }));
    const worker = new Worker(url);

    worker.onmessage = () => callback();
    URL.revokeObjectURL(url);

    return () => worker.terminate();
}

export function plainTimer (callback, ms)
{
    const timer = setInterval(callback, ms);

    return () => clearInterval(timer);
}
