"""Compile the two linked views of each worked example, keyed by stable note IDs."""
import re

from study import ROOT, fail, read

KINDS = {"cpu", "disk", "file", "hub", "user", "queue", "cache", "clock",
         "matrix", "key", "net", "code", "chart", "model", "sum", "memory"}


def diagrams(number, topics, pages):
    path = ROOT / "guides/diagrams" / (number + ".txt")
    head, actors, nodes, events = read(path).strip().split("\n\n")
    fail(head == "# " + number and len(actors.split()) == 4, str(path))
    graph = {}
    for line in nodes.splitlines():
        label, role = line.split(" | ")
        slot, kind, title, value = label.split(" ", 3)
        fail(re.fullmatch("[a-l]", slot) and slot not in graph and kind in KINDS, line)
        fail(title and value.strip() and role.strip(), number + " 缺少组件说明 " + slot)
        graph[slot] = dict(kind=kind, name=title, value=value, role=role)
    steps = []
    ids = set()
    used = set()
    for line in events.splitlines():
        key, step_id, lane, routes, action, detail, source = line.split(" | ")
        fail(re.fullmatch(r"[1-9]\d*(?:-[1-9]\d*)?", source), line)
        bounds = source.split("-")
        page, end = int(bounds[0]), int(bounds[-1])
        fail(1 <= page <= end <= pages, f"{number} 图解步骤 {step_id} 原文页码越界 {source}")
        fail(step_id.isdecimal() and int(step_id) not in ids, number + " 图解步骤编号异常 " + step_id)
        ids.add(int(step_id))
        fail(re.fullmatch("[1-4]{2}", lane) and action and detail, line)
        parts = routes.split(",")
        for route in parts:
            points = route.removeprefix("!")
            fail(points and set(points) <= graph.keys(), line)
            used.update(points)
            # Long links use row and column gaps. Browser tests check the rendered paths.
            fail(all(a != b for a, b in zip(points, points[1:])), line)
        steps.append(dict(key=key, id=int(step_id), lane=lane, paths=parts, action=action,
                          detail=detail, page=page, end=end))
    fail(used == graph.keys(), f"{number} 孤立节点 {used ^ graph.keys()}")
    fail({s["key"] for s in steps} == set(topics), number + " 图解与知识点不匹配")
    return dict(actors=actors.split(), graph=graph, events=steps)
