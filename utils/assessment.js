const assessmentLimits = {
    ia1: 40,
    ia2: 40,
    assignment: 20
};

function calculateAssessment(input) {

    const result = {};

    for (const [field, maximum] of Object.entries(assessmentLimits)) {

        const value = input[field];

        if (value === undefined || value === null || value === "") {
            result[field] = null;
            continue;
        }

        if (
            typeof value !== "number" ||
            !Number.isFinite(value) ||
            value < 0 ||
            value > maximum
        ) {
            throw new Error(
                field + " must be between 0 and " + maximum
            );
        }

        result[field] = value;
    }

    const completed = Object.values(result).every(
        value => value !== null
    );

    result.score = completed
        ? Number(
            (result.ia1 + result.ia2 + result.assignment)
                .toFixed(2)
          )
        : null;

    result.status = completed ? "Evaluated" : "Pending";

    return result;
}

module.exports = {
    assessmentLimits,
    calculateAssessment
};
