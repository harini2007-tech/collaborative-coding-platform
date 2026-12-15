import docker

client = docker.from_env()

container = client.containers.run(
    "python:3.12",
    ["python", "-c", "num = int(input()); print(num * num)"],
    stdin_open=True,
    detach=True
)

print("Container created:", container.id)

socket = container.attach_socket(
    params={"stdin": 1, "stream": 1}
)

socket._sock.sendall(b"5\n")

container.wait()

output = container.logs().decode()

print("OUTPUT:")
print(output)

container.remove(force=True)