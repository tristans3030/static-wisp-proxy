import EpoxyTransport from '/epoxy/index.mjs';

function toHeaderEntries(headers) {
  if (Array.isArray(headers)) return headers;
  if (!headers) return [];

  return Object.entries(headers).flatMap(([name, value]) => {
    if (Array.isArray(value)) {
      return value.map((item) => [name, String(item)]);
    }
    return [[name, String(value)]];
  });
}

function toBareHeaders(headers) {
  const bareHeaders = {};

  for (const [name, value] of headers) {
    const key = name.toLowerCase();
    if (key in bareHeaders) {
      if (Array.isArray(bareHeaders[key])) {
        bareHeaders[key].push(value);
      } else {
        bareHeaders[key] = [bareHeaders[key], value];
      }
    } else {
      bareHeaders[key] = value;
    }
  }

  return bareHeaders;
}

export default class EpoxyAdapter extends EpoxyTransport {
  async request(remote, method, body, headers, signal) {
    const response = await super.request(
      remote,
      method,
      body,
      toHeaderEntries(headers),
      signal,
    );

    return {
      ...response,
      headers: toBareHeaders(response.headers),
    };
  }

  connect(url, protocols, requestHeaders, onopen, onmessage, onclose, onerror) {
    return super.connect(
      url,
      protocols,
      toHeaderEntries(requestHeaders),
      onopen,
      onmessage,
      onclose,
      onerror,
    );
  }
}
