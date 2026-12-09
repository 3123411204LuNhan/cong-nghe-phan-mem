const httpLoopback = /^http:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?=[:/]|$)/i;
const localHost = /^(?:localhost|127\.0\.0\.1|\[::1\]|10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2})$/i;

export const resolveConnection = ({
  api, socket, web, platform, device, development, metroAddress, browserHost,
}: {
  api?: string;
  socket?: string;
  web?: string;
  platform: string;
  device: boolean;
  development: boolean;
  metroAddress?: string;
  browserHost?: string;
}) => {
  const metroHost = metroAddress?.match(/^(?:\w+:\/\/)?(\[[^\]]+\]|[^:/]+)/)?.[1];
  const requestedHost = platform === "web" ? browserHost : metroHost;
  const reachableHost = requestedHost && localHost.test(requestedHost) ? requestedHost : "localhost";
  const devHost = platform === "android" && !device ? "10.0.2.2"
    : platform === "ios" && !device ? "localhost" : reachableHost;

  const resolve = (value: string | undefined, fallback: string) => {
    const url = value?.trim().replace(/\/+$/, "") || fallback;
    return development ? url.replace(httpLoopback, `http://${devHost}`) : url;
  };

  const apiUrl = resolve(api, "http://localhost:3000/api/v1");
  return {
    apiUrl,
    socketUrl: resolve(socket, apiUrl.replace(/\/api\/v1$/, "")),
    webUrl: resolve(web, "http://localhost:5173"),
  };
};
