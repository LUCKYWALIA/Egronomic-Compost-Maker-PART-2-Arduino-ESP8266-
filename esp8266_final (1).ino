/*
  ESP8266 Soil Gateway
  Receives CSV from Arduino over SoftwareSerial (D5/D6)
  Posts JSON to backend with WiFi auto-reconnect
  
  CSV format from Arduino: N,P,K,temperature,humidity
  Example: 45,30,60,28.5,65.2
*/

#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <WiFiClient.h>
#include <SoftwareSerial.h>

// --- PINS (D5=RX receives from Arduino D4 TX) ---
#define ESP_RX_PIN D5
#define ESP_TX_PIN D6

SoftwareSerial arduinoSerial(ESP_RX_PIN, ESP_TX_PIN);

// ============================================================
// !! CHANGE THESE BEFORE UPLOADING !!
const char* WIFI_SSID     = "YOUR_WIFI_NAME";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";
const char* SERVER_URL    = "http://YOUR_LAPTOP_IP:5000/api/data/ingest";
const char* API_KEY       = "YOUR_BACKEND_INGEST_API_KEY";
const char* DEVICE_ID     = "DEVICE-001";
// ============================================================

// WiFi watchdog
unsigned long lastWifiCheck = 0;
const long wifiCheckEvery   = 5000; // check every 5s

// ====================================================================
void setup() {
  Serial.begin(115200);
  arduinoSerial.begin(9600); // must match Arduino espSerial baud

  Serial.println("\n--- ESP8266 Soil Gateway ---");
  connectWiFi();
}

// ====================================================================
void loop() {
  // Always maintain WiFi first
  maintainWiFi();

  // Read CSV line from Arduino
  if (arduinoSerial.available()) {
    String line = arduinoSerial.readStringUntil('\n');
    line.trim();

    if (line.length() > 0) {
      Serial.print("From Arduino: ");
      Serial.println(line);
      sendToServer(line);
    }
  }
}

// ====================================================================
// WIFI
// ====================================================================
void connectWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  Serial.print("Connecting to ");
  Serial.print(WIFI_SSID);

  int tries = 0;
  while (WiFi.status() != WL_CONNECTED && tries < 40) {
    delay(500);
    Serial.print(".");
    tries++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\nConnected!");
    Serial.print("IP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("\nFailed to connect — will retry in loop");
  }
}

void maintainWiFi() {
  unsigned long now = millis();
  if (now - lastWifiCheck < wifiCheckEvery) return;
  lastWifiCheck = now;

  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi lost — reconnecting...");
    WiFi.disconnect();
    delay(500);
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

    int tries = 0;
    while (WiFi.status() != WL_CONNECTED && tries < 20) {
      delay(500);
      Serial.print(".");
      tries++;
    }

    if (WiFi.status() == WL_CONNECTED) {
      Serial.println("\nReconnected! IP: " + WiFi.localIP().toString());
    } else {
      Serial.println("\nStill offline — will retry");
    }
  }
}

// ====================================================================
// PARSE CSV + POST TO SERVER
// ====================================================================
void sendToServer(String csv) {
  // --- Parse CSV: N,P,K,temperature,humidity ---
  int c1 = csv.indexOf(',');
  int c2 = csv.indexOf(',', c1 + 1);
  int c3 = csv.indexOf(',', c2 + 1);
  int c4 = csv.indexOf(',', c3 + 1);

  if (c1 == -1 || c2 == -1 || c3 == -1 || c4 == -1) {
    Serial.println("Bad CSV format — skipping: [" + csv + "]");
    return;
  }

  String N    = csv.substring(0,       c1);
  String P    = csv.substring(c1 + 1,  c2);
  String K    = csv.substring(c2 + 1,  c3);
  String temp = csv.substring(c3 + 1,  c4);
  String hum  = csv.substring(c4 + 1);

  N.trim(); P.trim(); K.trim(); temp.trim(); hum.trim();

  // Basic sanity check — fields should not be empty
  if (N.length() == 0 || temp.length() == 0 || hum.length() == 0) {
    Serial.println("Empty fields — skipping");
    return;
  }

  // Check WiFi
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("No WiFi — skipping POST");
    return;
  }

  // --- Build JSON ---
  String payload = "{";
  payload += "\"deviceId\":\""  + String(DEVICE_ID) + "\",";
  payload += "\"N\":"           + N    + ",";
  payload += "\"P\":"           + P    + ",";
  payload += "\"K\":"           + K    + ",";
  payload += "\"temperature\":" + temp + ",";
  payload += "\"humidity\":"    + hum;
  payload += "}";

  Serial.print("POST payload: ");
  Serial.println(payload);

  // --- POST with 2 retries ---
  for (int attempt = 1; attempt <= 2; attempt++) {
    WiFiClient client;
    HTTPClient http;

    http.begin(client, SERVER_URL);
    http.setTimeout(8000);
    http.addHeader("Content-Type", "application/json");
    http.addHeader("x-api-key", API_KEY);

    int code = http.POST(payload);

    if (code > 0) {
      Serial.print("POST OK — HTTP ");
      Serial.println(code);
      Serial.println(http.getString());
      http.end();
      return; // success — done
    } else {
      Serial.print("Attempt " + String(attempt) + " failed: ");
      Serial.println(http.errorToString(code));
      http.end();
      if (attempt < 2) delay(1500);
    }
  }
  Serial.println("Both POST attempts failed");
}
