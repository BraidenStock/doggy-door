#include <WiFiNINA.h>

// Wi-Fi info (fill in to run, replace with placeholders before submitting)
char ssid[] = "gilligan";
char pass[] = "Braiden#1";

// Your AWS server
char server[] = "13.221.121.176";
int port = 8080;

WiFiClient client;

void setup() {
  Serial.begin(9600);
  delay(2000);

  Serial.println("Connecting to Wi-Fi...");
  while (WiFi.status() != WL_CONNECTED) {
    WiFi.begin(ssid, pass);
    delay(5000);
  }

  Serial.println("Connected!");
  Serial.print("IP Address: ");
  Serial.println(WiFi.localIP());
}

void loop() {
  // 1. Read the sensor
  int lightValue = analogRead(A0);
  String jsonData = "{\"light\":" + String(lightValue) + "}";

  // 2. Connect to the server
  Serial.println("Connecting to server...");
  if (client.connect(server, port)) {
    Serial.println("Connected to server.");

    // 3. Send the HTTP request
    client.println("POST /api/sensor HTTP/1.1");
    client.println("Host: 13.221.121.176");
    client.println("Content-Type: application/json");
    client.print("Content-Length: ");
    client.println(jsonData.length());
    client.println("Connection: close");
    client.println();
    client.print(jsonData);

    Serial.print("Sensor data sent: ");
    Serial.println(jsonData);

    // 4. Show the server's reply
    unsigned long start = millis();
    while (client.connected() && millis() - start < 5000) {
      while (client.available()) {
        char c = client.read();
        Serial.write(c);
      }
    }
    client.stop();
    Serial.println();
  } else {
    Serial.println("Connection failed.");
  }

  // 5. Wait 10 seconds, then send again
  delay(10000);
}