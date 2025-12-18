from flask import Flask, request, jsonify
from bleak import BleakScanner, BleakClient
import asyncio
import threading

TARGET_NAME = "Tscan-Sensor"
INTERVAL_CHAR_UUID = "5678"

latest_temp = None
latest_mac = None
ble_loop = asyncio.new_event_loop()

app = Flask(__name__)


# ================= BLE SCAN LOOP =================
async def scan_loop():
    global latest_temp, latest_mac

    while True:
        devices = await BleakScanner.discover(timeout=2.0)

        for d in devices:
            if TARGET_NAME in (d.name or ""):
                latest_mac = d.address

                data = d.metadata.get("manufacturer_data", {})
                for _, raw in data.items():
                    try:
                        s = raw.decode()
                        if "tp:" in s:
                            temp = float(s.replace("tp:", "").replace("C", ""))
                            latest_temp = temp
                            print("BLE Temp:", temp)
                    except:
                        pass


def ble_thread():
    asyncio.set_event_loop(ble_loop)
    ble_loop.run_until_complete(scan_loop())


# ================= WRITE INTERVAL =================
async def write_interval(mac, interval):
    print(f"Writing interval {interval} to {mac}")

    async with BleakClient(mac) as client:
        await client.write_gatt_char(INTERVAL_CHAR_UUID, str(interval).encode())
        print("✓ Interval updated")


def async_write_interval(mac, interval):
    asyncio.run_coroutine_threadsafe(
        write_interval(mac, interval),
        ble_loop
    )


# ================= FLASK API =================

@app.get("/temperature/latest")
def get_latest():
    return jsonify({
        "temperature": latest_temp,
        "mac": latest_mac
    })


@app.post("/sensor/interval")
def set_interval():
    data = request.get_json()
    interval = int(data.get("interval", 5))

    if not latest_mac:
        return jsonify({"error": "Sensor not found"}), 400

    async_write_interval(latest_mac, interval)

    return jsonify({"status": "ok", "interval": interval})


# ================= MAIN =================
if __name__ == "__main__":
    t = threading.Thread(target=ble_thread, daemon=True)
    t.start()

    app.run(host="0.0.0.0", port=5000)
