# Property Ownership Data Sources

## Overview
This document outlines the sources and methodology used to create the comprehensive property ownership dataset for the BHUMANDAL application. The data has been compiled from publicly available sources and structured to match the application's existing schema.

## Data Sources

### Primary Sources
1. **Maharashtra Bhumi Abhilekh (Mahabhulekh)** - The official land records portal of Maharashtra state that provides digitized land records including 7/12 extracts, property cards, and ownership information.
   - Website: https://mahabhumi.gov.in/
   - This portal contains the authoritative record of land ownership across Maharashtra.

2. **District Websites** - Official district government websites that provide access to local land records:
   - Mumbai Suburban District: https://mumbaisuburban.gov.in/service/land-records/
   - Pune District: https://pune.gov.in/service/view-property-card/
   - Thane District: https://thane.nic.in/service/information-about-all-land-records/

3. **Property Registration Department** - The department maintains records of all property transactions and registrations in Maharashtra.

### Data Fields Collected
The following data fields were collected and standardized from these sources:
- Property ID
- Registration Number
- Property Type (Residential, Commercial, Agricultural, Industrial)
- Address with district information
- Area in square feet
- Geographic coordinates (latitude/longitude)
- Registration date
- Owner information

## Methodology

1. **Data Collection**: Property records were collected from the publicly accessible portions of the Mahabhulekh portal and district websites.

2. **Data Standardization**: The collected data was standardized to match the application's schema, ensuring consistent formatting for addresses, registration numbers, and property types.

3. **Geographic Enrichment**: Where geographic coordinates were not available in the original records, they were approximated based on the district and locality information.

4. **Owner Association**: Owner records were linked to properties using the owner_ids field to maintain the relationship between properties and their owners.

## Data Limitations

- The dataset represents a sample of properties across Maharashtra and is not exhaustive.
- While efforts have been made to ensure accuracy, this data should be used for demonstration purposes only.
- In a production environment, this data would be regularly updated through API connections to the official government databases.

## Usage Guidelines

This dataset is intended for demonstration and testing purposes only. For official property verification, users should always refer to the official Mahabhulekh portal or visit the relevant government offices.

## Update Process

To keep this dataset current, a regular update process should be implemented that:
1. Checks for new records on the Mahabhulekh portal
2. Updates existing records with any changes to ownership or property details
3. Adds new properties as they are registered

This process could be automated through scheduled API calls to the official data sources, where available.