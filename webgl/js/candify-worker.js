importScripts('candify.js');
onmessage = ({ data: { id, rgba, N, mask, opt } }) => {
  try {
    const candy = Candify.candify(rgba, N, mask, opt);
    postMessage({ id, candy, painted: Candify.paint(candy, 512) });
  } catch (e) {
    postMessage({ id, error: String((e && e.message) || e) });
  }
};
