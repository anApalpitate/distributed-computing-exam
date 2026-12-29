"""Compile linked component maps, timelines and descriptions for each example."""
import re

from study import ROOT, fail, read

KINDS = {"cpu", "disk", "file", "hub", "user", "queue", "cache", "clock",
         "matrix", "key", "net", "code", "chart", "model", "sum", "memory"}


def component_views(number, graph, steps):
    blocks = read(ROOT / "guides/diagram-views.txt").strip().split("\n\n")
    matches = [block for block in blocks if block.startswith(number + " ")]
    fail(len(matches) == 1, number + " 图解分组缺失或重复")
    head, *lines = matches[0].splitlines()
    for group in head.split()[1:]:
        label, keys = group.split(":")
        fail(re.fullmatch("[0-3].+", label) and keys, group)
        for key in keys:
            fail(key in graph and "category" not in graph[key], number + " 分类重复或未知 " + key)
            graph[key].update(category=label[1:], color=int(label[0]))
    fail(all("category" in node for node in graph.values()), number + " 组件缺少分类")

    views, start = [], 0
    for line in lines:
        spec, note = line.split(" | ")
        sequence, grid, title = spec.split()
        keys = [item.split(":") for item in sequence.split(",")]
        ids = [int(i) for i, primary in keys]
        events = steps[start:start + len(ids)]
        fail([s["id"] for s in events] == ids and note, number + " 分图步骤不符 " + line)
        rows = grid.split("/")
        fail(len(rows) <= 2 and 2 <= len(rows[0]) <= 4 and len(set(map(len, rows))) == 1, line)
        nodes = [k for s in events for p in s["paths"] for k in p.lstrip("!")]
        fail(sorted(set(nodes)) == sorted(grid.replace("/", "").replace(".", "")), number + " 分图组件不符 " + line)
        # Adjacent cells stay adjacent when transposed. Only opposite diagonals can cross.
        pos = {k: (x, y) for y, row in enumerate(rows) for x, k in enumerate(row)}
        for event, (_, primary) in zip(events, keys):
            fail(primary and set(primary) <= set("".join(event["paths"]).replace("!", "")),
                 f"{number} {title} 重点组件未参加本步 {primary}")
            event["primary"] = primary
            centers = {}
            for path in event["paths"]:
                route = path.lstrip("!")
                for a, b in zip(route, route[1:]):
                    x, y = pos[a]
                    u, v = pos[b]
                    fail(max(abs(x-u), abs(y-v)) == 1, f"{number} {title} 非相邻连线 {a}{b}")
                    center = (x+u, y+v)
                    fail(centers.setdefault(center, {a, b}) == {a, b}, f"{number} {title} 交叉连线 {a}{b}")
        replay = title.startswith("*")
        title = title.removeprefix("*")
        fail(title and (not replay or start > 0), number + " 回看点应设在中间阶段")
        views.append(dict(start=start, rows=rows, title=title, note=note, replay=replay))
        start += len(ids)
    fail(start == len(steps), number + " 分图未覆盖全部步骤")
    fail(sum(v["replay"] for v in views) <= 2, number + " 最多两个回看点")
    return views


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
            fail(all(a != b for a, b in zip(points, points[1:])), line)
        steps.append(dict(key=key, id=int(step_id), lane=lane, paths=parts, action=action,
                          detail=detail, page=page, end=end))
    fail(used == graph.keys(), f"{number} 孤立节点 {used ^ graph.keys()}")
    fail({s["key"] for s in steps} == set(topics), number + " 图解与知识点不匹配")
    views = component_views(number, graph, steps)
    return dict(actors=actors.split(), graph=graph, events=steps, views=views)
