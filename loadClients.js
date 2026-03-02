/**
 * Function to load and parse the JSON data for clients attached to the PDF.
 * @returns {Object} Parsed JSON data.
 */
function loadClientsJSONData() {
    try {
        // Load the JSON data attached to the PDF
        var jsonAttachment = this.getDataObjectContents('clients.json');
        var jsonContent = util.stringFromStream(jsonAttachment, 'utf-8');
        var clientData = JSON.parse(jsonContent);

        // Log the loaded clientData for debugging
        console.println('Loaded Client Data: ' + JSON.stringify(clientData));
        return clientData;
    } catch (e) {
        console.println('\nError loading JSON: ' + e.message);
        return null;
    }
}

/**
 * Initializes the client dropdown with data from the JSON file.
 */
function loadClientsToDropdown() {
    var clientData = loadClientsJSONData();  // Call function to load client data
    if (!clientData) return;

    // Prepare the items for the combobox
    var comboBoxItemsArray = [];

    // Loop through the client data array
    for (var clientIndex = 0; clientIndex < clientData.length; clientIndex++) {
        var client = clientData[clientIndex];

        // Check if client has the expected properties for label and value
        if (client.label && client.value) {
            comboBoxItemsArray.push({
                label: client.label, // Directly use the loaded client label
                value: client.value  // Directly use the loaded client value
            });
        } else {
            console.println('Client data missing properties for index ' + clientIndex);
        }
    }

    // Validate the client dropdown field
    var clientDropdownField = this.getField('service_orders_owner_or_ordered_by');
    if (!clientDropdownField) {
        console.println("\nError: Field 'service_orders_owner_or_ordered_by' not found.");
        return;
    }

    if (clientDropdownField.type !== 'combobox') {
        console.println("\nError: The 'service_orders_owner_or_ordered_by' field is not a ComboBox.");
        return;
    }

    // Clear previous items in the dropdown
    clientDropdownField.clearItems();

    // Fill the combobox with new items
    for (var itemIndex = 0; itemIndex < comboBoxItemsArray.length; itemIndex++) {
        clientDropdownField.insertItemAt(comboBoxItemsArray[itemIndex].label, comboBoxItemsArray[itemIndex].value);
    }

    console.println('\nClient dropdown updated successfully!');
}

// Call this function to load the client data into the dropdown
//loadClientsToDropdown();