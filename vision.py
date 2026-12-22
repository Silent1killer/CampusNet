"""AI photo scan: YOLOX-tiny object detection (pretrained on COCO). Runs offline, no API key."""
import base64, os
from collections import Counter

import cv2
import numpy as np
import onnxruntime as ort

NAMES = ("person,bicycle,car,motorcycle,airplane,bus,train,truck,boat,traffic light,fire hydrant,stop sign,parking meter,bench,"
  "bird,cat,dog,horse,sheep,cow,elephant,bear,zebra,giraffe,backpack,umbrella,handbag,tie,suitcase,frisbee,skis,snowboard,"
  "sports ball,kite,baseball bat,baseball glove,skateboard,surfboard,tennis racket,bottle,wine glass,cup,fork,knife,spoon,"
  "bowl,banana,apple,sandwich,orange,broccoli,carrot,hot dog,pizza,donut,cake,chair,couch,potted plant,bed,dining table,"
  "toilet,tv,laptop,mouse,remote,keyboard,cell phone,microwave,oven,toaster,sink,refrigerator,book,clock,vase,scissors,"
  "teddy bear,hair drier,toothbrush").split(",")
CATEGORY = {"book": "Books", "Furniture": ["chair", "couch", "bed", "dining table", "bench"],
            "Electronics": ["tv", "laptop", "mouse", "remote", "keyboard", "cell phone", "clock"],
            "Kitchen": ["bottle", "cup", "bowl", "microwave", "oven", "toaster", "refrigerator", "fork", "knife", "spoon"]}
_session = None


def category(name):
    if name == "book":
        return "Books"
    return next((c for c, v in CATEGORY.items() if isinstance(v, list) and name in v), "Other")


def scan(data, threshold=0.35):
    """Return (found objects, annotated image as base64 JPEG). Raises ValueError for a bad image."""
    global _session
    img = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("Not a readable image")
    if _session is None:
        _session = ort.InferenceSession(os.path.join(os.path.dirname(os.path.abspath(__file__)), "models", "yolox_tiny.onnx"),
                                        providers=["CPUExecutionProvider"])
    size = 416
    scale = min(size / img.shape[0], size / img.shape[1])
    small = cv2.resize(img, (max(1, int(img.shape[1] * scale)), max(1, int(img.shape[0] * scale))))
    canvas = np.full((size, size, 3), 114, np.uint8)
    canvas[:small.shape[0], :small.shape[1]] = small
    out = _session.run(None, {_session.get_inputs()[0].name: canvas.transpose(2, 0, 1)[None].astype(np.float32)})[0][0]
    grids, strides = [], []
    for s in (8, 16, 32):  # decode YOLOX grid outputs into pixel boxes
        n = size // s
        x, y = np.meshgrid(np.arange(n), np.arange(n))
        grids.append(np.stack((x, y), 2).reshape(-1, 2))
        strides.append(np.full((n * n, 1), s))
    grids, strides = np.concatenate(grids), np.concatenate(strides)
    xy, wh = (out[:, :2] + grids) * strides, np.exp(out[:, 2:4]) * strides
    scores = out[:, 4:5] * out[:, 5:]
    ids, conf = scores.argmax(1), scores.max(1)
    boxes = np.concatenate((xy - wh / 2, wh), 1) / scale
    keep = cv2.dnn.NMSBoxesBatched(boxes.tolist(), conf.tolist(), ids.tolist(), threshold, 0.45)
    found = []
    for i in np.array(keep).flatten():
        x, y, w, h = boxes[i].astype(int)
        name, c = NAMES[ids[i]], int(round(float(conf[i]) * 100))
        found.append({"name": name, "confidence": c})
        cv2.rectangle(img, (int(x), int(y)), (int(x + w), int(y + h)), (52, 177, 242), 3)
        cv2.putText(img, f"{name} {c}%", (int(x), max(20, int(y) - 6)), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (61, 61, 15), 2)
    found.sort(key=lambda f: -f["confidence"])
    return found, base64.b64encode(cv2.imencode(".jpg", img)[1].tobytes()).decode()


def counts(found):
    return Counter(f["name"] for f in found)
