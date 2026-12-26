"""Turns u2netp.onnx (U^2-Net small, Apache-2.0) into the two files that cutout-worker.js reads.

    python3 convert_u2netp.py u2netp.onnx ../webgl/model

The graph only has conv, relu, max pool, concat, bilinear resize, add and sigmoid, so it is
written out as a short list of steps. Weights are stored as 16-bit floats, which halves the
download to 2.3 MB with no visible change (8-bit weights were tried: they ruin the mask)."""
import json, sys, numpy as np, onnx
from onnx import numpy_helper as nh

src, dst = sys.argv[1], sys.argv[2]
m = onnx.load(src); g = m.graph
W = {i.name: nh.to_array(i) for i in g.initializer}
short, steps, blob, off = {g.input[0].name: 0}, [], [], 0
def idn(n): return short.setdefault(n, len(short))
def put(a):
    global off
    b = a.tobytes(); b += b'\0' * (-len(b) % 4); blob.append(b); o = off; off += len(b); return o
for n in g.node:
    A = {a.name: onnx.helper.get_attribute_value(a) for a in n.attribute}; i, o = n.input, n.output[0]
    if n.op_type == 'Conv':
        w = W[i[1]]; q = w.astype('<f2').transpose(2, 3, 1, 0)      # HWIO
        steps.append(['conv', idn(i[0]), idn(o), list(q.shape), A['dilations'][0], put(q), put(W[i[2]].astype('<f4'))])
    elif n.op_type in ('Relu', 'Sigmoid'): steps.append([n.op_type.lower(), idn(i[0]), idn(o)])
    elif n.op_type == 'MaxPool': steps.append(['pool', idn(i[0]), idn(o)])
    elif n.op_type == 'Add': steps.append(['add', idn(i[0]), idn(i[1]), idn(o)])
    elif n.op_type == 'Concat' and A['axis'] == 1: steps.append(['cat', [idn(x) for x in i], idn(o)])
    elif n.op_type == 'Resize': steps.append(['up', idn(i[0]), idn(o), o])
# sizes of the resizes: take them from the real run
import onnxruntime as ort
outs = [s[3] for s in steps if s[0] == 'up']
for o in outs: m.graph.output.append(onnx.helper.make_empty_tensor_value_info(o))
r = ort.InferenceSession(m.SerializeToString()).run(outs, {g.input[0].name: np.zeros((1, 3, 320, 320), 'f4')})
size = {o: a.shape[2] for o, a in zip(outs, r)}
for s in steps:
    if s[0] == 'up': s[3] = size[s[3]]
open(f'{dst}/u2netp.bin', 'wb').write(b''.join(blob))
json.dump({'input': 0, 'output': short[g.output[0].name], 'size': 320, 'steps': steps}, open(f'{dst}/u2netp.json', 'w'), separators=(',', ':'))
print(len(steps), 'steps', off, 'bytes')
