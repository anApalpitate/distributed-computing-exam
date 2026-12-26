"""Compile the two linked views of each worked example, keyed by stable note IDs."""
import re

from study import ROOT, fail, read

KINDS = {"cpu", "disk", "file", "hub", "user", "queue", "cache", "clock",
         "matrix", "key", "net", "code", "chart", "model", "sum", "memory"}


def diagrams(number, topics):
    path = ROOT / "guides/diagrams" / (number + ".txt")
    head, actors, nodes, events = read(path).strip().split("\n\n")
    fail(head == "# " + number and len(actors.split()) == 4, str(path))
    graph = {}
    for line in nodes.splitlines():
        slot, kind, title, value = line.split(" ", 3)
        fail(re.fullmatch("[a-l]", slot) and slot not in graph and kind in KINDS, line)
        graph[slot] = dict(kind=kind, name=title, value=value)
    steps = []
    used = set()
    for line in events.splitlines():
        key, lane, routes, action, detail = line.split(" | ")
        fail(re.fullmatch("[1-4]{2}", lane) and action and detail, line)
        parts = routes.split(",")
        for route in parts:
            points = route.removeprefix("!")
            fail(points and set(points) <= graph.keys(), line)
            used.update(points)
            for a, b in zip(points, points[1:]):
                x, y = ord(a) - 97, ord(b) - 97
                fail(a != b, line)
                # Long orthogonal links and 2×1 bends take the gap between rows/columns.
                for mark in graph.keys() - {a, b}:
                    z = ord(mark) - 97
                    dx, dy = y % 4 - x % 4, y // 4 - x // 4
                    if sorted([abs(dx), abs(dy)]) in ([1, 2], [0, 2], [0, 3]):
                        continue  # the renderer takes the gap between rows or columns
                    for i in range(1, 20):
                        px = x % 4 + dx * i / 20 - z % 4
                        py = x // 4 + dy * i / 20 - z // 4
                        fail(abs(px) >= .41 or abs(py) >= .4, f"{number} {a}{b} 穿过 {mark}")
        steps.append(dict(key=key, lane=lane, paths=parts, action=action, detail=detail))
    fail(used == graph.keys(), f"{number} 孤立节点 {used ^ graph.keys()}")
    fail({s["key"] for s in steps} == set(topics), number + " 图解与知识点不匹配")
    return dict(actors=actors.split(), graph=graph, events=steps)
