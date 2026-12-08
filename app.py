import streamlit as st
import subprocess
import os
import urllib.request
import tarfile

st.set_page_config(page_title="ATM Mechanism Studio", layout="centered")
st.title("🏧 PivotAndPinion-Style ATM Dispenser Generator")
st.write("Adjust the mechanical parameters below and render an MP4 animation using headless Blender.")

# 1. Install Blender once into the container
BLENDER_DIR = "/tmp/blender-4.2.3-linux-x64"
BLENDER_BIN = f"{BLENDER_DIR}/blender"

@st.cache_resource
def setup_blender():
    if not os.path.exists(BLENDER_BIN):
        url = "https://blender.org"
        tar_path = "/tmp/blender.tar.xz"
        urllib.request.urlretrieve(url, tar_path)
        with tarfile.open(tar_path) as tar:
            tar.extractall("/tmp/")
    return BLENDER_BIN

# 2. User Controls in Streamlit
col1, col2 = st.columns(2)
with col1:
    roller_speed = st.slider("Roller Speed Multiplier", 0.5, 2.5, 1.0, 0.1)
    reject_bill = st.checkbox("Simulate Doubled/Rejected Bill", value=True)
with col2:
    fps = st.selectbox("Frame Rate (FPS)", [24, 30], index=0)
    duration_sec = st.slider("Duration (Seconds)", 2, 5, 3)

total_frames = fps * duration_sec

# 3. Generate Blender Python Script Dynamically
def write_blender_script():
    script_code = f"""
import bpy
import math

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'BLENDER_EEVEE_NEXT'
scene.render.resolution_x = 960
scene.render.resolution_y = 540
scene.render.fps = {fps}
scene.frame_start = 1
scene.frame_end = {total_frames}

def make_mat(name, color, metallic=0.2, roughness=0.4, emission=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission > 0:
        bsdf.inputs["Emission Color"].default_value = (*color, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission
    return mat

mat_chassis  = make_mat("Chassis", (0.14, 0.16, 0.19), metallic=0.5)
mat_roller   = make_mat("Roller", (0.95, 0.35, 0.05))
mat_bill_ok  = make_mat("ValidBill", (0.15, 0.65, 0.30))
mat_bill_bad = make_mat("RejectBill", (0.85, 0.25, 0.25))
mat_gate     = make_mat("Gate", (0.10, 0.55, 0.95))
mat_sensor   = make_mat("Sensor", (0.0, 1.0, 0.4), emission=5.0)

def add_box(name, size, loc, mat=mat_chassis):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    obj.data.materials.append(mat)
    return obj

# Housing & Bins
add_box("Backplate", (9.0, 0.2, 5.0), (0.5, 1.2, 0.5))
add_box("Cassette", (2.4, 1.8, 0.15), (-2.5, 0, -1.0))
add_box("RejectBin", (2.0, 1.8, 1.4), (2.2, 0, -1.3))
add_box("CashStack", (2.0, 1.4, 1.4), (-2.5, 0, -0.2), mat=mat_bill_ok)

# Rollers
rollers = []
for name, x, z, r, d in [
    ("Pick", -1.3, 0.85, 0.40, -1),
    ("Sep",  -1.3, 0.05, 0.30, -1),
    ("Feed1", 0.2, 1.45, 0.25, -1),
    ("Feed2", 0.2, 0.95, 0.25,  1),
    ("Exit1", 3.4, 1.45, 0.25, -1),
    ("Exit2", 3.4, 0.95, 0.25,  1),
]:
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=r, depth=1.5, location=(x, 0, z), rotation=(math.radians(90), 0, 0))
    obj = bpy.context.active_object
    obj.data.materials.append(mat_roller)
    rollers.append((obj, d))

sensor = add_box("Sensor", (0.08, 1.4, 0.45), (1.0, 0, 1.2), mat=mat_sensor)

# Diverter Gate
bpy.ops.mesh.primitive_cube_add(size=1, location=(0.45, 0, 0))
gate = bpy.context.active_object
gate.scale = (0.9, 1.4, 0.08)
gate.data.materials.append(mat_gate)
pivot = bpy.data.objects.new("Pivot", None)
pivot.location = (2.3, 0, 1.15)
scene.collection.objects.link(pivot)
gate.parent = pivot

bill = add_box("Banknote", (1.1, 1.3, 0.05), (-2.5, 0, 0.52), mat=(mat_bill_bad if {reject_bill} else mat_bill_ok))

mid_frame = int({total_frames} * 0.65)
for f in range(1, {total_frames} + 1):
    scene.frame_set(f)
    for r, d in rollers:
        r.rotation_euler[1] = d * (f * 0.25 * {roller_speed})
        r.keyframe_insert(data_path="rotation_euler", index=1)

    if not {reject_bill}:
        t = (f - 1) / max(1, ({total_frames} - 1))
        bill.location[0] = -2.5 + t * 7.2
        bill.location[2] = 0.52 + min(0.68, t * 2.5)
        pivot.rotation_euler[1] = 0.0
    else:
        if f <= mid_frame:
            t = (f - 1) / max(1, (mid_frame - 1))
            bill.location[0] = -2.5 + t * 4.8
            bill.location[2] = 0.52 + min(0.68, t * 2.5)
            bill.rotation_euler[1] = 0.0
            pivot.rotation_euler[1] = -math.radians(32) if f > mid_frame * 0.7 else 0.0
        else:
            t = (f - mid_frame) / max(1, ({total_frames} - mid_frame))
            bill.location[0] = 2.3 + t * 0.2
            bill.location[2] = 1.20 - t * 2.1
            bill.rotation_euler[1] = math.radians(65) * min(1.0, t * 2)
            pivot.rotation_euler[1] = -math.radians(32)

    bill.keyframe_insert(data_path="location")
    bill.keyframe_insert(data_path="rotation_euler", index=1)
    pivot.keyframe_insert(data_path="rotation_euler", index=1)

# Lighting & Camera
bpy.ops.object.light_add(type='SUN', location=(2, -5, 6))
bpy.context.active_object.data.energy = 3.0

bpy.ops.object.camera_add(location=(0.5, -10.5, 1.2))
cam = bpy.context.active_object
cam.rotation_euler = (math.radians(86), 0, 0)
scene.camera = cam

scene.render.filepath = "/tmp/frames/frame_"
"""
    with open("/tmp/render_atm.py", "w") as f:
        f.write(script_code)

# 4. Trigger Render Button
if st.button("🎬 Render ATM Animation"):
    with st.spinner("Downloading Blender (first run takes ~45 seconds)..."):
        blender_exe = setup_blender()

    os.makedirs("/tmp/frames", exist_ok=True)
    for old_file in os.listdir("/tmp/frames"):
        os.remove(os.path.join("/tmp/frames", old_file))

    write_blender_script()

    with st.spinner(f"Rendering {total_frames} frames in Blender..."):
        subprocess.run([blender_exe, "-b", "-P", "/tmp/render_atm.py", "-a"], check=True)
        subprocess.run([
            "ffmpeg", "-y", "-framerate", str(fps),
            "-i", "/tmp/frames/frame_%04d.png",
            "-c:v", "libx264", "-pix_fmt", "yuv420p", "/tmp/atm_output.mp4"
        ], check=True)

    st.success("Render complete!")
    st.video("/tmp/atm_output.mp4")
    with open("/tmp/atm_output.mp4", "rb") as video_file:
        st.download_button("⬇️ Download MP4 Video", video_file, file_name="atm_explainer.mp4")
